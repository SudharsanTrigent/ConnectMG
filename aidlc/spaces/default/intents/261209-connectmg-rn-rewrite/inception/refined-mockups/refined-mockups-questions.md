# Refined Mockups Questions

## Q1. [Design] Which items that the Figma design shows, but the requirements leave out, should be built?

Why this is asked: the Figma Home screen shows Goals rings for This Week and This Month, and a search button in the header. The Figma Summary screen shows a Performance Metrics block (Monthly, YTD, ITD), Codes and E and O or License cards, and a refresh button. The requirements only list Home statistics and visit counts, and they leave out the production metrics on Summary.

- A. Build everything the Figma shows, read-only items included
- B. Build only what the requirements list, and leave the other Figma items out for now
- C. Build the Home items and the Summary performance metrics, codes and license cards, but not the header search
- D. Not yet defined
- X. Other (please specify)

[Answer]: A. Build everything the Figma shows, read-only items included

## Q2. [Design] Which screen orientations should the app support?

Why this is asked: every Figma frame is portrait at iPad size (810 by 1236). Tablets are often used sideways, and a landscape layout is extra design and test work.

- A. Portrait only, as in the Figma frames
- B. Portrait and landscape, with the layout adapting to the width
- C. Not yet defined
- X. Other (please specify)

[Answer]: X. Other (please specify) - As per the FIGMA, you can proceed with Portrait now. I will add the landscape later, So, we can make it as second priority

## Q3. [Design] How should loading, empty and error screens be designed?

Why this is asked: the Figma shows one empty state (the "No call plan created" card on Call Plan) and no loading or error states in the screens I read.

- A. Design them from the design system tokens in the interaction spec: a skeleton or spinner for loading, an icon with text for empty, and the red status color with a Retry button for errors
- B. The designer will add them to Figma before they are built
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Design them from the design system tokens in the interaction spec: a skeleton or spinner for loading, an icon with text for empty, and the red status color with a Retry button for errors

## Q4. [Design] How should the Check In switch on the Summary screen behave?

Why this is asked: the Figma shows Check In as an on and off switch. A check-in sends data to the real server, and the Flutter app only allows it when the agent is within 250 m and the rep is not already checked in elsewhere.

- A. Switching on asks "Check in at this agent?" first, and switching off asks "Check out?" first. The switch is disabled with a reason when the check is not allowed
- B. Switching sends the call at once, with no question. The switch is disabled with a reason when the check is not allowed
- C. Not yet defined
- X. Other (please specify)

[Answer]: A. Switching on asks "Check in at this agent?" first, and switching off asks "Check out?" first. The switch is disabled with a reason when the check is not allowed

## Consolidated Summary Confirmation

- Figma items beyond the requirements: build everything the Figma shows, read-only items included (Home goals, header search, Summary performance metrics, codes, license cards, refresh button). This adds to the requirements and to the hours (Q1)
- Orientation: portrait now, as in the Figma frames. Landscape is added later as a second priority (Q2)
- Loading, empty and error screens: designed from the design system tokens in the interaction spec (Q3)
- Check In switch: asks "Check in at this agent?" before switching on and "Check out?" before switching off, and is disabled with a reason when the check is not allowed (Q4)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
