import { HashRouter, Route, Routes } from "react-router-dom";
import { SettingsProvider } from "../data/settings";
import { SessionProvider } from "../data/session";
import { IndexPage } from "../pages/IndexPage";
import { FormMenuPage } from "../pages/FormMenuPage";
import { InputFormPage } from "../pages/InputFormPage";
import { InputListPage } from "../pages/InputListPage";
import { PdfViewPage } from "../pages/PdfViewPage";
import { SettingsPage } from "../pages/SettingsPage";

export default function App() {
  return (
    <SettingsProvider>
      <SessionProvider>
        <HashRouter>
          <Routes>
            <Route path="/" element={<IndexPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/form" element={<FormMenuPage />} />
            <Route path="/input-form/:offset" element={<InputFormPage />} />
            <Route path="/input-list" element={<InputListPage />} />
            <Route path="/pdf-view" element={<PdfViewPage />} />
            <Route path="*" element={<IndexPage />} />
          </Routes>
        </HashRouter>
      </SessionProvider>
    </SettingsProvider>
  );
}
