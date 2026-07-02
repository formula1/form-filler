
# Index Page
- upload pdf
- recently chosen files

# Form Filler Page
## Data
- Raw PDF
- PDF Images
- Extracted Inputs
- User Values

## Menu
### Continue Form Button
- Disabled if the Form has been completed fully
- Goes to `/input-form/:current-offset`
### Save Button
- Saves tar with raw PDF, PDF Images, Parsed JSON Inputs and User Values
### Publish PDF
- Creates a pdf with all of the inputs on top of it
### Review Inputs Link
### View PDF Link

## Pages
### Loading Page
- load PDF into memory
- convert PDF into Images
- pass images to vision assistant
- store inputs extracted from images
### Input Form Page - ``/input-form/:number``
- For a given `VisionInput`
  - we display the input, description and a submit button
- After submit
  - If previous page was input list, go to `/input-list#input-id`
  - If previous page was pdf view, go to `/pdf-view#page-number`
  - If at the final input, go to `/review-page`
  - else, current-offset++, go to `/input-form/:current-offset`
### Input List Page
- For each input
  - display title and value
    - can click button to see description in a lightbox
    - can click button to go to `/input-form/:input-offset`
### PDF View Page
- For Each Page
  - Display Page
  - For Each Input Value in Page
    - Write Input Values on top of it
    - Can click on the input value to go to `/input-form/:input-offset`

