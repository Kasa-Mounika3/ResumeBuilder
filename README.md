# ATS-Friendly Resume Builder

A premium, responsive single-page web application designed to build, preview, and generate professional, ATS-friendly resumes. The application uses vanilla web technologies and produces vector-based, high-fidelity PDFs with fully selectable text and clickable hyperlinks.

---

## ✨ Features

- **Clean Blank Slate**: Starts with blank inputs on fresh load, with an option to easily reset fields using the **Clear Form** button.
- **Dynamic Form Fields**: Input sections for Basic Details, Professional Summary, detailed Education history (Graduation, Intermediate/Class XII, and School/Class X), dynamic Experience and Projects listings, and custom Skill Categories.
- **ATS-Friendly LaTeX Layout**: The preview outputs a classic, minimal serif layout utilizing high-quality **EB Garamond** typography with proper margins, spacing, and bold/italic elements optimized for automated screening engines.
- **Selectable & Clickable PDF Output**: Generates PDFs using native browser printing (`window.print()`). Unlike canvas-based generators, this produces vector text that can be copied/selected and retains active links for LinkedIn, GitHub, and email addresses.
- **Smart Theme Toggle**: Instantly toggles between sleek modern Dark mode and clean Light mode.
- **Resume Parser Engine**: Built-in heuristic text extraction engine powered by `PDF.js` and `Mammoth.js`. Users can copy-paste text or upload an existing PDF, DOCX, or TXT resume to automatically parse and pre-populate form inputs.
- **Responsive Design**: Side-by-side split editor and preview workspace on desktop that gracefully responsive-wraps on mobile screens.

---

## 🛠️ Technology Stack

- **Structure**: Semantic HTML5
- **Styling**: Modern Vanilla CSS3 (using CSS custom properties, CSS Grid/Flexbox, and `@media print` queries)
- **Logic & Harvester**: Pure Vanilla JavaScript (Client-side state manager and dynamic DOM generator)
- **External Assets**:
  - **Google Fonts**: *EB Garamond* (resume page serif) and *Inter* (editor panel sans-serif)
  - **Font Awesome**: Iconography for the editor and controls
  - **PDF.js**: Client-side PDF text extraction
  - **Mammoth.js**: Client-side DOCX plain-text extraction

---

## 🚀 How to Run

Since the application is built entirely using client-side vanilla web technologies, no installation or compilation step is required.

1. Clone or download this project directory.
2. Open the project root folder.
3. Open `index.html` directly in any web browser (Double-click or drag-and-drop).
   - *Optional:* To run via a local development server, run:
     ```bash
     npx serve .
     ```
     Then open the output localhost URL in your browser.

---

## 📄 PDF Export Instructions

To save your resume with selectable text and active links:

1. Fill out your details in the editor.
2. Click **Generate Resume** to switch to the document preview panel.
3. Click the **Download PDF** button.
4. In the browser print dialog:
   - Set **Destination** to **Save as PDF**.
   - Make sure **Layout** is set to **Portrait**.
   - Set **Paper Size** to **A4** (or **Letter**).
   - Set **Margins** to **Default** (or **None** to let the CSS print rules govern spacing).
   - Click **Save**.
