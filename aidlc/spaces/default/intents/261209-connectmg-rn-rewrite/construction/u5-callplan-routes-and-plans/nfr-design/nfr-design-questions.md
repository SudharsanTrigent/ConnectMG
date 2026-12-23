# NFR Design Questions: u5-callplan-routes-and-plans

This Unit is Optimize Routes, Create and Update Call Plan, and the Work view. Like U2 and U4 it is a UI Unit, so only the performance, security and logical component designs are produced. The earlier design choices still hold and are not asked again: no automatic retry (the rep taps Retry), plain-text rendering of server and Google text, old answers dropped after a server switch or sign-out, and the U4 map page in `react-native-webview` with no info window on a pin tap. The questions below settle points the NFR Requirements review left open.

## Q1. [Product owner] Which day is selected when Optimize Routes or Work opens, and which day is asked for first?
Why this is asked: the 5 second target is for the selected day, but days are asked Monday to Friday one after another. If the selected day is Wednesday it would wait for Monday and Tuesday first, and miss the target. Flutter always opens on Monday.
- A. Open on today's day when the week is the current week and today has stops, otherwise on the first day that has stops. Ask for the selected day first, then the other days Monday to Friday. A day the rep taps later moves to the front of the queue
- B. As Flutter does: always open on Monday and ask Monday to Friday in order. The 5 second target then covers Monday only
- C. Not yet defined
- X. Other (please specify)
[Answer]: B. As Flutter does: always open on Monday and ask Monday to Friday in order. The 5 second target then covers Monday only

## Q2. [Architect] How long should one route request wait for Google before it fails?
Why this is asked: Flutter waits 20 seconds for each day. The days are asked one after another, so on a bad connection the week can take up to 100 seconds before every day has failed. A shorter limit shows the failure and Retry sooner, but a slow but working connection could fail a day that would have answered.
- A. Keep 20 seconds per day, as Flutter does. While a day waits, its chip shows a loading mark, and the rep can still use the screen
- B. 10 seconds per day, so the week worst case is 50 seconds. A failed day shows Retry
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Keep 20 seconds per day, as Flutter does. While a day waits, its chip shows a loading mark, and the rep can still use the screen

## Q3. [Architect] Should Optimize Routes and Work use the same map page as Set Region and Search Results?
Why this is asked: Unit 4 built one map page (a copy of the Flutter `map.html` inside `react-native-webview`) that shows pins by message. Optimize Routes and Work also need numbered pins, a route line and a ticked colour. Flutter draws all of these on the same page.
- A. Reuse the same map page and add three checked messages to it: the route line, numbered pins, and the ticked colour. One page to test and secure
- B. Make a second, separate map page for routes, so Unit 4's page does not change
- C. Not yet defined
- X. Other (please specify)
[Answer]: A. Reuse the same map page and add three checked messages to it: the route line, numbered pins, and the ticked colour. One page to test and secure

## Consolidated Summary Confirmation
- Looks correct
- Request changes

[Answer]: Looks correct
