import {
  createContext, useCallback, useContext, useRef, useState, type ReactNode,
} from "react";
import type { PageStatus, SavedSession, UserValue, VisionInput } from "../types";
import { loadPdf, renderPage, type LoadedPdf, type RenderedPage } from "./pdf";
import { publishPdf } from "../write/pdf";
import * as db from "./db";
import type { VisionAssistant } from "../tools/vision-ai";

export type SessionState = {
  id: string,
  name: string,
  createdAt: number,
  pdf: ArrayBuffer,
  pageCount: number,
  inputs: VisionInput[],
  values: Record<string, UserValue>,
  extractedPages: number[],
}

type SessionContextValue = {
  session: SessionState | null,
  pageStatus: Record<number, PageStatus>,
  extractionError: string | null,
  renders: Record<number, RenderedPage>,

  startFromFile(file: File): Promise<void>,
  openSaved(id: string): Promise<boolean>,
  importFromFile(file: File): Promise<void>,
  ensureExtraction(assistant: VisionAssistant): void,
  getRender(pageNumber: number): Promise<RenderedPage>,
  setValue(inputId: string, value: UserValue): void,
  exportSession(): void,
  publish(): Promise<void>,
}

const SessionContext = createContext<SessionContextValue | null>(null);

function toSaved(state: SessionState): SavedSession {
  return {
    id: state.id,
    name: state.name,
    createdAt: state.createdAt,
    updatedAt: Date.now(),
    pageCount: state.pageCount,
    pdf: state.pdf,
    inputs: state.inputs,
    values: state.values,
    extractedPages: state.extractedPages,
  };
}

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState | null>(null);
  const [pageStatus, setPageStatus] = useState<Record<number, PageStatus>>({});
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [renders, setRenders] = useState<Record<number, RenderedPage>>({});

  const docRef = useRef<LoadedPdf | null>(null);
  const sessionRef = useRef<SessionState | null>(null);
  const renderCacheRef = useRef<Map<number, Promise<RenderedPage>>>(new Map());
  const extractingRef = useRef(false);

  const applySession = useCallback((next: SessionState | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  const persist = useCallback((state: SessionState) => {
    db.putSession(toSaved(state)).catch((error) => {
      console.error("Failed to save session", error);
    });
  }, []);

  const resetCaches = useCallback(() => {
    docRef.current = null;
    renderCacheRef.current = new Map();
    extractingRef.current = false;
    setRenders({});
    setPageStatus({});
    setExtractionError(null);
  }, []);

  const openState = useCallback((state: SessionState) => {
    resetCaches();
    const status: Record<number, PageStatus> = {};
    for (let page = 1; page <= state.pageCount; page++) {
      status[page] = state.extractedPages.includes(page) ? "done" : "pending";
    }
    setPageStatus(status);
    applySession(state);
  }, [applySession, resetCaches]);

  const startFromFile = useCallback(async (file: File) => {
    const pdf = await file.arrayBuffer();
    const doc = await loadPdf(pdf);
    const state: SessionState = {
      id: crypto.randomUUID(),
      name: file.name.replace(/\.pdf$/i, ""),
      createdAt: Date.now(),
      pdf,
      pageCount: doc.numPages,
      inputs: [],
      values: {},
      extractedPages: [],
    };
    openState(state);
    docRef.current = doc;
    persist(state);
  }, [openState, persist]);

  const openSaved = useCallback(async (id: string) => {
    const saved = await db.getSession(id);
    if (!saved) return false;
    openState({
      id: saved.id,
      name: saved.name,
      createdAt: saved.createdAt,
      pdf: saved.pdf,
      pageCount: saved.pageCount,
      inputs: saved.inputs,
      values: saved.values,
      extractedPages: saved.extractedPages,
    });
    return true;
  }, [openState]);

  const importFromFile = useCallback(async (file: File) => {
    const parsed = JSON.parse(await file.text());
    if (!parsed || typeof parsed.pdfBase64 !== "string") {
      throw new Error("Not a form-filler save file");
    }
    const state: SessionState = {
      id: typeof parsed.id === "string" ? parsed.id : crypto.randomUUID(),
      name: typeof parsed.name === "string" ? parsed.name : file.name,
      createdAt: typeof parsed.createdAt === "number" ? parsed.createdAt : Date.now(),
      pdf: base64ToBuffer(parsed.pdfBase64),
      pageCount: typeof parsed.pageCount === "number" ? parsed.pageCount : 0,
      inputs: Array.isArray(parsed.inputs) ? parsed.inputs : [],
      values: parsed.values && typeof parsed.values === "object" ? parsed.values : {},
      extractedPages: Array.isArray(parsed.extractedPages) ? parsed.extractedPages : [],
    };
    if (!state.pageCount) {
      const doc = await loadPdf(state.pdf);
      state.pageCount = doc.numPages;
      docRef.current = doc;
    }
    openState(state);
    persist(state);
  }, [openState, persist]);

  const getDoc = useCallback(async (): Promise<LoadedPdf> => {
    const state = sessionRef.current;
    if (!state) throw new Error("No session open");
    if (!docRef.current) {
      docRef.current = await loadPdf(state.pdf);
    }
    return docRef.current;
  }, []);

  const getRender = useCallback(async (pageNumber: number): Promise<RenderedPage> => {
    const cache = renderCacheRef.current;
    let pending = cache.get(pageNumber);
    if (!pending) {
      pending = getDoc().then((doc) => renderPage(doc, pageNumber));
      pending.then(
        (rendered) => setRenders((prev) => ({ ...prev, [pageNumber]: rendered })),
        () => cache.delete(pageNumber),
      );
      cache.set(pageNumber, pending);
    }
    return pending;
  }, [getDoc]);

  const ensureExtraction = useCallback((assistant: VisionAssistant) => {
    if (extractingRef.current) return;
    const state = sessionRef.current;
    if (!state) return;
    if (state.extractedPages.length >= state.pageCount) return;

    extractingRef.current = true;
    setExtractionError(null);

    (async () => {
      for (let page = 1; page <= (sessionRef.current?.pageCount ?? 0); page++) {
        const current = sessionRef.current;
        if (!current) break;
        if (current.extractedPages.includes(page)) continue;

        setPageStatus((prev) => ({ ...prev, [page]: "extracting" }));
        const rendered = await getRender(page);
        const pageInputs = await assistant.extractInputs(rendered.image);

        const latest = sessionRef.current;
        if (!latest) break;
        const next: SessionState = {
          ...latest,
          inputs: [
            ...latest.inputs.filter((input) => input.pdf_location.page !== page),
            ...pageInputs,
          ].sort((a, b) => a.pdf_location.page - b.pdf_location.page),
          extractedPages: [...latest.extractedPages, page].sort((a, b) => a - b),
        };
        applySession(next);
        persist(next);
        setPageStatus((prev) => ({ ...prev, [page]: "done" }));
      }
    })().catch((error) => {
      console.error("Extraction failed", error);
      setExtractionError(error instanceof Error ? error.message : String(error));
    }).finally(() => {
      extractingRef.current = false;
    });
  }, [applySession, getRender, persist]);

  const setValue = useCallback((inputId: string, value: UserValue) => {
    const state = sessionRef.current;
    if (!state) return;
    const next: SessionState = {
      ...state,
      values: { ...state.values, [inputId]: value },
    };
    applySession(next);
    persist(next);
  }, [applySession, persist]);

  const exportSession = useCallback(() => {
    const state = sessionRef.current;
    if (!state) return;
    const payload = {
      version: 1,
      id: state.id,
      name: state.name,
      createdAt: state.createdAt,
      pageCount: state.pageCount,
      pdfBase64: bufferToBase64(state.pdf),
      inputs: state.inputs,
      values: state.values,
      extractedPages: state.extractedPages,
    };
    downloadBlob(
      new Blob([JSON.stringify(payload)], { type: "application/json" }),
      `${state.name}.formfill.json`,
    );
  }, []);

  const publish = useCallback(async () => {
    const state = sessionRef.current;
    if (!state) return;
    const bytes = await publishPdf(state.pdf, state.inputs, state.values);
    downloadBlob(
      new Blob([bytes as unknown as BlobPart], { type: "application/pdf" }),
      `${state.name}-filled.pdf`,
    );
  }, []);

  return (
    <SessionContext.Provider value={{
      session, pageStatus, extractionError, renders,
      startFromFile, openSaved, importFromFile,
      ensureExtraction, getRender, setValue, exportSession, publish,
    }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
