# All4All mobile (iOS + Android)

Capacitor 8 shell that loads the live site, https://www.allforall.help. Web
changes reach app users on the next web deploy; only native changes (icons,
plugins, permissions) need a new store build.

| | |
|---|---|
| App name | All4All |
| Bundle ID / applicationId | `help.allforall.app` |
| iOS min | 15.0 |
| Android min / target SDK | 24 / 36 |

## Everyday commands

```bash
npm install
npm run assets        # regenerate icons + splash from assets/*.png
npx cap sync          # after changing capacitor.config.ts or plugins
npm run open:android  # Android Studio
npm run open:ios      # Xcode (needs full Xcode installed)
```

## Android release (Google Play)

1. Once: `./scripts/android-create-keystore.sh`. Back up `android/all4all-upload.jks`
   and its password; both are gitignored.
2. Each release: `./scripts/android-release.sh 1.0.0 1` (bump the second number
   every upload). Output: `android/app/build/outputs/bundle/release/app-release.aab`.
3. Play Console: create app "All4All", enrol in Play App Signing, upload the .aab
   to Internal testing first.

## iOS release (App Store)

1. Install Xcode from the App Store, then `sudo xcode-select -s /Applications/Xcode.app`.
2. Xcode > Settings > Accounts: sign in with the Apple Developer account.
3. App Store Connect: register bundle ID `help.allforall.app` and create the app.
4. Each release: `./scripts/ios-archive.sh 1.0.0 1 <TEAM_ID>` archives and uploads
   to TestFlight.

## Store listing checklist

- [ ] Apple Developer Program ($99/yr) and Google Play developer account ($25 once)
- [ ] App name "All4All" available in both stores (fallback: "All4All: Crisis Help")
- [ ] Privacy policy URL: https://www.allforall.help/privacy
- [ ] Support URL and contact email
- [ ] Short + full description, keywords, category (Social Networking or Lifestyle)
- [ ] Screenshots: iPhone 6.9", iPad 13" (iPad is enabled), Android phone; 1024 Play feature graphic
- [ ] Apple privacy nutrition labels / Play Data safety form (account email, name, location of requests)
- [ ] Account deletion: both stores require in-app account deletion when sign-up exists
- [ ] Demo login for the reviewers
- [ ] Content rating questionnaire (Play) and age rating (Apple)
- [ ] Donations: Apple allows only external donation links for approved nonprofits;
      confirm the Donate flow matches guideline 3.2.1(vi) / Play's donation policy

## Review risk

Apple guideline 4.2 (minimum functionality) rejects apps that are "just a website".
Before submitting to Apple, plan at least one native feature, e.g. push
notifications for new help requests near the user, native share, or offline crisis
contacts. Google Play is far less strict here.
