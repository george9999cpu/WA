# End-to-end tests

The flows drive the real app in Expo Go on an Android emulator or phone, like
in Lab 7. They run in the order set in `config.yaml`:

| Flow | What it checks |
| --- | --- |
| `01-sign-in-wrong-password` | empty form validation, wrong password error |
| `02-sign-in` | sign in, the session survives a restart |
| `03-create-listing` | listing validation, gallery photo, publish |
| `04-send-request` | a second user searches, opens the item and sends a request |
| `05-accept-request` | the owner accepts the request, the listing is reserved |
| `06-edit-profile` | required field error, then saving the profile |
| `07-sign-out` | sign out returns to the sign in screen |

## Run

Start the app with `npx expo start`, open an emulator, then run all flows with
two test accounts (passwords are passed in, never saved in the files):

```sh
maestro test .maestro -e APP_URL=exp://127.0.0.1:8081 -e EMAIL=first@example.com -e PASSWORD=... -e EMAIL2=second@example.com -e PASSWORD2=... -e TITLE="Maestro test jacket"
```

Screenshots are saved in `.maestro/screenshots`.
