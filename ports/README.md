# Ported prototypes

Prototypes OPL has already seen, brought into the one link as they were built. Each runs inside a kit hub page
(`screens/<name>/`), which gives it the presenter panel, the phone or desktop frame and the shell (js/port.js).
They keep their own CSS and script, so they are off the kit lint, and they are copies: re-copy from the source
when the source changes.

| Port | Source | Hub page | Changed in the copy |
|---|---|---|---|
| onboarding | `onboarding-round4-proto` (round 4, shared again 15 Dec) | screens/onboarding/ | nothing |
| bmr-intro | `opl-bmr-intro` (v3, 15 Dec: intro, rank reveal, ranks 2/4/6/10) | screens/bmr-intro/ | only the assets it uses |
| discovery-desktop | `opl-go-live-prototype` (v2, 15 Dec: go live, My network, Messages, My business) | screens/discovery-desktop/ | `fit()` inside the link: full width, flow screens (1024 tall) fit the frame's height |
