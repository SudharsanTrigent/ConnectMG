# Functional Design Questions: u3-prospects
## Q1. [Product owner] What should happen when the rep imports a file with the same name as one already on the tablet?
Why this is asked: AC5.1.3 says a second file is kept beside the first. The Flutter code keys each file by its name, so importing a file with the same name silently replaces the stored rows of the earlier one.
- A. Ask first: "A file named <name> is already on this tablet. Replace it?" with Replace and Cancel
- B. Replace it silently, as Flutter does
- C. Keep both, and add a number to the new one's name (for example "agents (2).xlsx")
- D. Not yet defined
- X. Other (please specify)
[Answer]:
## Q2. [Product owner] Which page sizes should the table offer?
Why this is asked: the Flutter page size control offers 10, 25, 50, 100 and All, starting at 10. The interaction spec written from the Figma lists 10, 25 and All.
- A. 10, 25, 50, 100 and All, starting at 10, as Flutter does
- B. 10, 25 and All, starting at 10, as the interaction spec says
- C. Not yet defined
- X. Other (please specify)
[Answer]:
## Q3. [Product owner] How should the search work?
Why this is asked: the Figma field says "Agency or Address or City or County". Flutter only filters once 3 characters are typed, and matches the text anywhere in Agency, Address, City, County, State, Country and Zip, ignoring case.
- A. As Flutter does: start at 3 characters, match anywhere in Agency, Address, City, County, State, Country and Zip, ignoring case, and go back to page 1
- B. Same as A but only in the four fields the Figma names: Agency, Address, City and County
- C. Filter from the first character typed, in the Flutter fields
- D. Not yet defined
- X. Other (please specify)
[Answer]:
## Q4. [Product owner] Which columns can be sorted, and how?
Why this is asked: the Figma table shows Agency, Rank, City, State and County, with sortable columns. Flutter sorts Agency, City, Zip and County; each tap cycles ascending, descending, then the original file order, and only one column is sorted at a time.
- A. Every column shown in the table can be sorted, one at a time, cycling ascending, descending, then file order, ignoring case. Rank sorts A, B, C, then blank
- B. Only Agency, City, Zip and County, as Flutter does
- C. Not yet defined
- X. Other (please specify)
[Answer]:
## Q5. [Product owner] What should the Columns button do?
Why this is asked: the Figma has a Columns button with the note "Agency, Rank, City, State and County shown. Tap a row for every field." Flutter has no column picker; this is new from the Figma.
- A. Open a list of every field (Agency, Contact, Rank, Address, City, State, County, Zip, Country, Phone, Email, Note) with a check box each. Agency always stays on. The choice is saved on the tablet and used for every file
- B. Same as A, but the choice lasts only until the app is closed
- C. Not yet defined
- X. Other (please specify)
[Answer]:
## Q6. [Product owner] Should there be a limit on the size of an imported file?
Why this is asked: prospect rows are stored on the tablet. A very large spreadsheet can make the import and the table slow, and the local store has practical limits. Flutter sets no limit.
- A. Reject a file with more than 5,000 data rows, with a message naming the limit. Files under the limit import normally
- B. No limit, as Flutter does
- C. Not yet defined
- X. Other (please specify)
[Answer]:
## Q7. [Product owner] What should "Open in Google Maps" open, and with which address?
Why this is asked: Flutter opens a Google Maps web link built from Address, State and Country. It leaves out City and Zip, so a common street name can find the wrong place. On an iPad the link opens the Google Maps app when it is installed, or the browser otherwise.
- A. The Google Maps search link, built from Address, City, State, Zip and Country (the non-blank ones). It opens the Google Maps app when installed, otherwise the browser. The button is disabled when every address field is blank
- B. The same link built from Address, State and Country only, as Flutter does
- C. On an iPad, Apple Maps instead; on Android, Google Maps
- D. Not yet defined
- X. Other (please specify)
[Answer]:
## Consolidated Summary Confirmation
(Filled in after the questions above are answered.)
[Answer]:
