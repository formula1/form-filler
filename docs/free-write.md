# Purpose

To make it easier for users to fill out pdf forms by extracting the inputs and asking the user qustions one at a time

# Solution

- User uploads the PDF
- Convert each PDF page to image
- Vision Assistant extracts inputs of each PDF page image
  - For each input
    - Type of input, input configuration, input description
    - location to put it, width and height of input
- For each input
  - display the input type with configuration
    - radio - options, display each option with description
    - checkbox - display checkbox with description
    - address - display map input
    - date - display date
    - dollar - amount, display number input with precision
    - text area - display description
  - Allow the user to request more information and maybe talk to an llm about it
  - If the input results in text, we may need to scale the text down to fit the input
    - width/height is calculated by
      - Paste text multiline text into a box
      - Find out the w/h ratio of the text
      - Find out the w/h ratio of the input
      - if text width is bigger than the input width - flag as problematic
      - if text height is bigger than the input height - flag as problematic
      - if only one is problematic - scale the text to the necessary dimension
      - if both are problematic
        - scale the text by width - if the scaled height is too big, scale by height instead
- After Finished
  - Display PDF with inputs on top with location/scale
  - User should review
  - Save PDF


# Things that would be nice
- Similar inputs (like name) - give a previous response as a clickable response
- Skip an input for later
- When converting pages
  - Prioritize the page with the earliest missing input
  - Run each page in the background
