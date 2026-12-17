# Bio-Bank-App

Bio-Bank-App is a web-based application for managing and tracking biological sample data, including blood, specimen, and primary culture samples. It provides features for sample registration, storage management, patient tracking, and data visualization.

# Deployment

Deployment link - https://varshitha101.github.io/Bio-Bank-App/login.html

## Features

- **User Authentication:** Secure login for authorized users.
- **Sample Registration:** Add and manage blood, specimen, and primary culture samples.
- **Box Management:** Visualize and manage storage boxes for different sample types.
- **Patient Tracking:** Search, view, and edit patient and sample data.
- **Data Sharing:** Share selected patient/sample data with external collaborators.
- **Progress Tracking:** Multi-step forms with progress indicators.
- **Data Visualization:** Integrated charts and statistics for sample data.
- **Export/Download:** Download sample and patient data as needed.

## Project Structure

```
Bio-Bank-App/
├── assets/
│   ├── css/
│   ├── images/
│   ├── js/
         ├── chart.js
         ├── index.js
├── default.html
├── home.html
├── login.html
├── README.md
├── search.html
├── statistics.html
├── todo.html
```

## Setup & Running

1. **Install [Visual Studio Code](https://code.visualstudio.com/).**
2. Open the project folder in VS Code.
3. Install the **Live Server** extension by Ritwick Dey from the Extensions Marketplace.
4. Click on `login.html` and select **"Go Live"** on the bottom right side of the VS Code tab to run the app in your browser.

For a video guide on starting the server with Live Server in VS Code, see: [How to use Live Server in VS Code](https://www.youtube.com/watch?v=9kEOkw_LvGU)

### Automatic startup on Windows

Install Node.js, then run `run_v2.bat` and approve the administrator prompt. It registers a Windows scheduled task that starts the server at boot, even before sign-in, and restarts it if it exits. Open `http://localhost:8000/login.html` to check the app. The application folder and Node.js executable must remain accessible to the Windows SYSTEM account.

To stop or start the server, open PowerShell as Administrator and run:

```powershell
Stop-ScheduledTask -TaskName "BioBank_NodeJS_Server"
Start-ScheduledTask -TaskName "BioBank_NodeJS_Server"
```

Run both commands in order to restart the server. Stopping the task does not disable automatic startup at the next boot.

If the server does not start, check `%ProgramData%\BioBank\server-startup.log` and the `BioBank_NodeJS_Server` task in Task Scheduler. Make sure port 8000 is not already in use. To disable automatic startup, delete that task in Task Scheduler.

## Version Control

### Version 1.7.1

Issues Resolved:

- Redesigned Login Page
- Added logo in the navbar
- Updated text in the Add Sample form
- Update Export script

<hr>

### Version 1.7.2

Issues Resolved:

- MRN Number not being displayed
- The logic for editing patient details has been updated in both the Search tab and the To-Do tab.

Changes Made:

- Content Update in Login page.

<hr>

### Version 1.7.3

Issues Resolved:

- In Search Tab - Reset function added (Sample Search).
- Issues in Excel.
- Issues related Pop messages when Cancel or Save & Exit is clicked.

Changes Made:

- Bio Bank Id should be of length 6(2 Alphabet + 4 Digits and not spaces).
- Keyboard Input allowed for date and time entry.
- Added Shared Sample Information in Excel.
- Changes in Subtype Options
- RCB score need to be greater than 3.28 and added 0 in RCB Class

<hr>

### Version 1.7.4

Issues Resolved:

- Date is enabled in statistics page

<hr>

### Version 1.7.5

Issues Resolved:

- Excel related issues.
- Statistic page related issue.
- Search filter related issues.
- Navigation and Form submission related issues.

<hr>

### Version 1.7.6

Issues Resolved

- Issues in the Excel.
- Alert message for "No data" in sample search appeared twice.
- Date was not displayed while viewing samples.

Changes Made:

- New logo has been updated.

<hr>

### Version 1.7.13

Issues Resolved:

- Issue resolved with excel download where Tissue Box Name column was missing for FT
- Issue resolved related mrn not being displayed and data getting cleared in bbnmrn node in firbase (tested at 3G network)
    1. Added condition to check mrn and bioBankId.
    2. Added loading screen to waiting mrn and data is loaded

<hr>

### Version 1.7.14

Issues Resolved:

- The issue related to the MRN number has been resolved.
- The Biobank ID has been disabled while editing the sample entry form through Pending Follow-up.

<hr>

### Version 1.7.15

Issues Resolved:

- Reversed the table view layout so that columns are now labeled 1–10 and rows are labeled A–J.

<hr>

### Version 1.7.16

Issues Resolved:

- Issue resolved related to columns begining labeled A–J and rows as 1–10.
- Resolved issue related to indexing in sample box.

<hr>

### Version 1.7.17

Issues Resolved:

- Resolved the issue related to the Box being stored in an old format.

<hr>

### Version 1.7.18

Issues Resolved:

- Resolved the issue related to FT and FN sample entry.

<hr>

### Version 1.7.19

Issues Resolved:

- Resolved the issue related to box selection in the sample entry form.

<hr>

### Version 1.7.20 - Version 1.7.27 & Version 1.8.0

Following features and changes have been incorporates:

- Ovarian, Cervical and Endometrial Cancer types have been added and their respective forms have been added.
- The Grade and Nodal Status columns have been removed from Individual Search and Sample Search.
- Grade column has been removed from Pending Entries and Pending Follow-up..
- Search parameters for the respective cancer types have been added to Sample Search.

<hr>

### Version 1.8.1

Following features and changes have been incorporates:

- Ovarian, Cervical and Endometrial Cancer box have been added in Sample tab (home.html).
- Database Structure has been updated based on SDD 0.8.

<hr>

### Version 1.8.2

Following features and changes have been incorporates:

- Auto Population of few fields in form are fixed.

<hr>

### Version 1.8.5

Following features and changes have been incorporates:

- Excel-related issues are resolved.
- Issue releated to auto population of field is resolved.
- Issue related to the shared tab is resolved.
- Issue related to the pending follow-up is resolved.

<hr>

### Version 1.8.6

Following features and changes have been incorporates:

- Excel-related issues are resolved.
- Issues related to the UI are resolved.
- Issues related to text changes are made.
- Format has been updated from "YY-S-1111" to "YY-S-11111" for the Biopsy HPE number and Surgery HPE number fields in Ovary Cancer, and for the Paraffin Block Number field in Cervical, Ovary, and Endometrium cancer types.
- Issue related to entries being updated in the wrong sequence order is resolved.
- Options for the question "Other Tissue / Organ Involvement" in Endometrium cancer have been updated.
- Issues in the Sample search tab are resolved.
    <hr>

### Version 1.8.7

Following features and changes have been incorporates:

1. An erase button has been added to all radio buttons and checkboxes in the Meta-Data form and Cancer-specific forms for all 3 cancer types.
2. The issue related to the Histological Subtype in the cervical cancer sample search has been resolved.
3. For Grade in Ovary Cancer type:
   The following options are available by default:
    1. Not applicable
    2. GB, borderline tumor
    3. G1, well-differentiated
    4. G2, moderately differentiated
    5. G3, poorly differentiated
    6. GX, cannot be assessed

    Additional grade options are dynamically added based on the selected Histological Subtype as follows:
    1. Microinvasive mucinous adenocarcinoma
        - FIGO Grade 1 (5% or less of non-squamous solid growth)
        - FIGO Grade 2 (6% to 50% of non-squamous solid growth)
        - FIGO Grade 3 (more than 50% of non-squamous solid growth)
        - Silverberg Grade 1 (scores 3–5)
        - Silverberg Grade 2 (scores 6–7)
        - Silverberg Grade 3 (scores 8–9)
        - Low-grade, growth pattern-based
        - High-grade, growth pattern-based
        - Other growth pattern-based grading

    2. Mucinous adenocarcinoma
        - FIGO Grade 1 (5% or less of non-squamous solid growth)
        - FIGO Grade 2 (6% to 50% of non-squamous solid growth)
        - FIGO Grade 3 (more than 50% of non-squamous solid growth)
        - Silverberg Grade 1 (scores 3–5)
        - Silverberg Grade 2 (scores 6–7)
        - Silverberg Grade 3 (scores 8–9)
        - Low-grade, growth pattern-based
        - High-grade, growth pattern-based
        - Other growth pattern-based grading

    3. Endometrioid carcinoma
        - FIGO Grade 1 (5% or less of non-squamous solid growth)
        - FIGO Grade 2 (6% to 50% of non-squamous solid growth)
        - FIGO Grade 3 (more than 50% of non-squamous solid growth)
        - Silverberg Grade 1 (scores 3–5)
        - Silverberg Grade 2 (scores 6–7)
        - Silverberg Grade 3 (scores 8–9)

    4. Endometrioid carcinoma, seromucinous type
        - FIGO Grade 1 (5% or less of non-squamous solid growth)
        - FIGO Grade 2 (6% to 50% of non-squamous solid growth)
        - FIGO Grade 3 (more than 50% of non-squamous solid growth)
        - Silverberg Grade 1 (scores 3–5)
        - Silverberg Grade 2 (scores 6–7)
        - Silverberg Grade 3 (scores 8–9)

    5. Sertoli-Leydig cell tumor
        - Grade 1 (low-grade)
        - Grade 2 (high-grade)
        - Grade 3 (high-grade)

    6. Immature teratoma
        - Low-grade
        - High-grade
        - Grade 1 (low-grade)
        - Grade 2 (high-grade)
        - Grade 3 (high-grade)

<hr>

### Version 1.8.8

- The node structure has been updated for Fw (the node used for the Followup form) and Os (the node used for the Shared Form)

<hr>

### Version 1.8.9

- Issue resolved related to Pending follow-up count.
- Issue resolved related to excel.

<hr>

### Version 1.8.10

- Added Head and Neck Cancer with all functionality.

<hr>

### Version 1.8.11

- The meta-data form for Head and Neck Cancer type has been updated according to the Excel document shared on 11-06-2026.
- Head & Cancer Type and Tumor Site have been added to the Search parameters for Head and Neck Cancer type.

<hr>

### Version 1.8.12

- Issues related to "Histological Subtype" have been resolved.
- The option population for the "All Samples Received Together?" question has been made dynamic.
- Issues related to Sample Search and its search parameters have been resolved.
- Issue related Excel has been resolved.

<hr>

### Version 1.8.13

- Excel releated issue has been resolved.
- The Histological Type question is now dependent on the Head & Neck Type. For Pharynx cases, it will additionally depend on the Head & Neck Type, Tumor Site, and HPV Status.
- For a single MRN number, only one Bio-bank ID will be linked, and data for multiple cancer types can be entered.

<hr>

### Version 1.8.14

- Issues related to Histological Type-Subtype have been resolved.
- HPV Status has been added to Sample Search Parameters.

<hr>

### Version 1.8.15

- Added Lung Cancer to form entry and Search Sample.

<hr>

### Version 1.8.16

- Updated the Bootstrap, jQuery, and Firebase imports by removing duplicate versions and standardizing them to a single version for each library.

<hr>

### Version 1.8.17

- Issue related to Excel is resolved.
- Resolved an issue related to auto-population between biopsy to resection and resection to event.
- Resolved an issue related to a mismatch in the option for the "Inflammation" question.
- Resolved an issue where Histological Type was editable in view mode.

<hr>

### Version 1.9.0

- Added Anal, Colorectal, Esophageal, and Gastric Cancer types to form entry and Search Sample.
- Removed Unused Images, Files, and Scripts from the project to reduce the size of the repository.

<hr>

### Version 1.9.1

- Resolved an issue related to the "Sub-mucosal Invasion" question in the Anal and Colorectal Cancer form.
- Question are made specific to the selected cancer type in the Sample Entry form.

<hr>

### Version 1.9.2

- Question are made specific to the selected cancer type in the Sample Entry form.
- Resolved an issue related to UI in the Anal and Colorectal Cancer form.
- Resolved Blocker in Esophageal Cancer form.
- Added logic to disable scroll and hide scroll option in Sample Entry form for input fields with type number.
- Resolved issue related to the "PNI" question in the gastric and esophageal cancer form.

<hr>

### Version 1.9.3

- Resolved issue related Excel download in the Anal, Colorectal, Esophageal, and Gastric Cancer types.
- Renamed "AN Specific" to "CO Specific" in the Colorectal Cancer Sample Entry form.
- Resolved an issue where the "Other Subtype" question was not displayed in the Esophageal Cancer Sample Entry form.

<hr>

### Version 1.9.4

- Resolved issue related box not getting updated when clicked on previous button.

<hr>

### Version 1.9.5

Head & Neck Cancer Sample Entry Form Updates:

- Changed "Head & Neck Cancer type" to "Head & Neck location".
- Reordered fields on the second page so that "Head & Neck location", "Tumour site", and "Tumour subsite" appear first.
- Updated the "HPV status" option "Others" to "NA".
- Updated "Tumour subsite" so that textbox-entry is only available for the "Others" option.
- Configured "HPV status" and "p16 IHC" to appear only when "Tumour site" is set to "Oropharynx".
- Mapped options for "HPV independent Histological subtype" to "Equivocal", "Unknown", and "NA" alongside "Negative".
- Enabled the text box for "Closest Specimen Margin(s) to Invasive Tumor" and "Specimen Margin(s) Involved by Invasive Tumor (per orientation)" when "Specify location(s) of closest specimen margin" is selected.
- Added fields similar to Cervical Cancer NART (and its related fields) to the first page.
- Updated "Macroscopic Tumor Extent" to appear only when "Major and minor Salivary Gland" is selected in "Head & Neck location". For all other types, a separate "pTNM" field is included after "Tumor Extent".
- Changed "Number of Tested Nodes" and "Number of Positive Nodes" to numeric input fields.
- Removed the "Regional lymph nodes present" option under "Regional Lymph Node Status".
- Conditional logic updates for "Regional Lymph Node Status":
    - Selecting "Not applicable (no regional lymph nodes submitted or found)" hides: "Number of Nodes tested", "Number of Positive Nodes", "Nodal site with tumour", "Laterality of Lymph Node(s) with Tumour", "Size of Largest Nodal Metastatic Deposit (cm)", and "Extranodal Extension (ENE)".
    - Entering 0 for "Number of Positive Nodes" hides: "Nodal site with tumour", "Laterality of Lymph Node(s) with Tumor", "Size of Largest Nodal Metastatic Deposit (cm)", and "Extranodal Extension (ENE)".
- Added a text box to the "Other" option in "Histological Type", and removed the text box entry from the related "Histological Subtype" options.
- Added "Minor Salivary Gland" to the "Tumour Site" options.

General Form Updates:

- Moved the "sTILs Percent Scores" field to the Metadata form (updated across Head and Neck, Breast, and Lung Cancer Sample Entry forms).

<hr>

### Version 1.9.6

- Fixed the issue where "Histological Type" did not populate at Resection to Event and Biopsy to Resection.
- Resolved the issue where the NART and related questions were not populating in Excel.
- Resolved the issue where "Regional lymph nodes present" and related fields were not hiding.
- Added "Others" to the "Surgeon name" field in Lung Cancer.
- Added "sTILs Percent Scores" to all other cancer types.
- Updated the option from "germine" to "germline" in the "Genetic Testing Results" field for Ovarian Cancer.
- Replaced "BRCA NGS" with "BRCA NGS Panel" in Ovarian Cancer.
- Removed the field "Mutation report available Y/N" below "Surgery date" in Form 2 for Ovarian Cancer.
- Configured Locoregional Chemotherapy in Ovarian Cancer so that selecting HIPEC, NIPEC, or PIDAC displays the related fields.
- Removed IHC and KI67 from Form 3 in Ovarian Cancer.

<hr>

### Version 1.9.7

- Resolved an issue where "Dosage & Fractions" were not displayed in Excel for Head and Neck Cancer.
- Added "Surgeon Name (Other)" column in Excel for Lung Cancer.
- Removed the 'IHC' and 'KI67' columns from the Excel export for Ovarian cancer.

<hr>

### Version 1.9.9

- Added Rectum Cancer.
- Added PDL-1 to search parameters for Lung Cancer.

<hr>

### Version 1.9.10

- Moved the question "Relationship of Tumor to Esophagogastric Junction" from 1st page to 2nd page in Gastric and Esophageal cancer.
- Resolved an issues in the Excel Download.

<hr>
