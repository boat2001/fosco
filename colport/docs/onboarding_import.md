# Onboarding Import Script

Script location: `backend/src/scripts/onboard.js`  
NPM command:
```bash
npm run onboard -- --entity students --college foso --file ./imports/students.xlsx
```

## Supported input types
- `.json`
- `.csv`
- `.xlsx` / `.xls`
- `.txt` (delimiter-based like CSV)

## Entities
- `students`
- `admins`

## Required flags
- `--entity students|admins`
- `--college <college_code>`
- `--file <path_to_file>`

Optional:
- `--college-name "College Name"`

## Student import notes
- Identifiers accepted: `email`, `index_no`, or `application_number`.
- Category values can include `admitted`, `continuing`, `alumni`.
- Imported users are marked `passwordSetupRequired=true` to enforce first secure login.

## Admin import notes
- Accepts institutional and personal contact fields.
- Roles are normalized and limited to 2 roles.
- Imported admins are set to OTP-first login with password setup required.
