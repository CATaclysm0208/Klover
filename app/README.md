# Klover

Invite-only accountability app. Klovy judges a solo goal. A crew of 3 to 8 votes yes or no.

The study demo at the repository root is a separate app. This Flutter app lives in `app/`. Cloud Functions live in `app/functions` and deploy to `asia-east2`. The live `cat-aclysm-aba4b` project is not used.

```
flutter run -d chrome
cd functions && npm test
```

Preview screens are at `/#/preview/shell`, `/#/preview/vote`, `/#/preview/circles`, and the other names in `lib/screens.dart`.
