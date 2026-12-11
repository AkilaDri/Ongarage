# Before launch

Things that only work properly once there is a backend, or that must be removed from a release build.

## On Feed and OnMart (owner app)

- Save posts, comments, "me too", follows and accepted feed rules on the server (they are lost on reload).
- Report and block, for posts, comments and people.
- Run the phone-number / abuse check on the server too, not only in the app.
- Flag an account that sends the same phone number to many people (numbers are allowed in private owner-to-owner chats).
- Send the "time ran out, still looking?" and "found" notices as push notifications.
- Remove the simulations: shop replies (`context/MartContext`), the followed post being "found" after 30 s and the seeded posts (`context/WallContext`), the "xyz" part nobody has, and the other owner's comment on your own post (`components/mart/WallFeed.tsx`, development builds only).
- On Feed's post length is 7 days; development builds use 3 minutes (`constants/feed.ts`, switched by `__DEV__`).
