# Weather Sunscreen release account recovery

The release owner coordinates a lost device, exposed signing material or an unexpected submission. Pause uploads, merges that trigger deployment, signing and further distribution until the scope is clear. Record UTC times, affected service names, app version, build, commit, observed events and decisions in a private incident log. Exclude credentials, personal information and raw logs.

## Contain the incident

Work from a trusted device. Tell the account holder through a verified channel. Only authorized administrators may change account access. Handle each affected service separately.

1. For a missing Mac or phone, have the owner lock it using their device management or Find My controls. Preserve recovery options. On a trusted device, [review Apple Account access](https://support.apple.com/en-us/102560), change compromised credentials, confirm recovery contacts and review trusted devices. Keep a missing device in Find My while recovery is pending.
2. For GitHub, [end unrecognized sessions](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/viewing-and-managing-your-sessions). Revoke affected tokens and keys. Review access grants, workflow changes, release tags and the [account security log](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/reviewing-your-security-log).
3. For Apple, have the appropriate administrator [revoke a compromised App Store Connect API key](https://developer.apple.com/documentation/appstoreconnectapi/revoking-api-keys) immediately. Review team roles, profiles, builds, submissions and release settings for this app. Treat a signing certificate separately. Identify all affected apps with the team before changing shared signing material. Follow [Apple’s certificate guidance](https://developer.apple.com/help/account/certificates/certificates-overview/) and recheck pending builds after revocation.
4. If affected, revoke the specific [Expo access token](https://docs.expo.dev/accounts/programmatic-access/). Review builds, submissions, project roles and available [Expo audit logs](https://docs.expo.dev/accounts/audit-logs/). Record any limits on log access.

## Resume safely

Compare release history against the last trusted commit, build number and signed archive. If an unauthorized update is waiting for manual release, keep it on hold and escalate to the account holder. If an affected build is live, have the owner assess stopping phased distribution, user notification and a corrective build with a higher number. Preserve settings, local reminders and user data.

Before restoring access, verify screen lock and disk encryption on each release machine with its owner. Confirm that affected credentials were retired and replacement access is limited to the necessary roles. Check expected access with a read-only lookup of the correct app, then verify a signed build and its entitlements. Record who cleared each step, supporting evidence and residual risk. Require release approval for the exact candidate before continuing.
