# Weather Sunscreen · iOS 1.4.0 candidate

App Store ID 6753883444. Bundle identifier `com.mneves.weather-suncreen-app`. The generated minimum iOS version is 16.4. Confirm the next unused build number and the public URLs at submission time.

## English

**Subtitle**

Local weather and UV reminders

**Description**

Check today's UV index, see when the sun rises and sets, and plan around a ten-day forecast. Review current conditions, hourly UV and the daily chance of rain. Choose your preferred units, language and appearance.

Start a reminder with a current UV reading. Saved timers keep counting down offline. Undo restores your last change. Turn on notifications in Settings to receive a local reminder, subject to device permission. Choose the alerts you want to see in your inbox.

Weather forecasts come from Open-Meteo. The app sends approximate coordinates to request the forecast and stores your last location locally. Forecasts can change. Follow the sunscreen label and reapply after swimming, sweating or towel drying. The timer cannot tell you how long it is safe to stay in the sun.

**What's new**

The home screen now shares one forecast with the detail screens. Saved timers work offline, saved locations are labelled and missing UV data is clearly marked. This update also improves unit changes, weather alerts and Portuguese translations.

## Português do Brasil

**Subtítulo**

Previsão, índice UV e lembrete

**Descrição**

Confira o índice UV de hoje, os horários do nascer e do pôr do sol e a previsão para dez dias. Consulte as condições atuais, o UV por hora e a chance de chuva. Escolha as unidades, o idioma e a aparência do aplicativo.

Com a leitura de UV atual, registre a aplicação de protetor solar. O lembrete salvo continua sem conexão. Use Desfazer para recuperar o estado anterior. Ative as notificações nos Ajustes e autorize o envio no aparelho para receber um aviso local. Escolha quais alertas deseja ver em Mensagens.

O app consulta o Open-Meteo com coordenadas aproximadas e salva o último local no aparelho. As previsões podem mudar. Siga as instruções do rótulo e reaplique após nadar, suar ou se secar com a toalha. O temporizador não determina um tempo seguro de exposição ao sol.

**Novidades**

A tela inicial e os detalhes agora usam a mesma previsão. Lembretes salvos funcionam sem internet. O app identifica o local salvo e avisa quando o índice UV está indisponível. Melhoramos a troca de unidades, os alertas e a tradução.

## App Review notes

No account is required. Allow foreground location and refresh Home. With a current UV reading, record an application, clear it and tap Undo. In Settings check the version, privacy policy and temperature unit. Weather and UV requests send approximate coordinates to Open-Meteo. [Product information](https://github.com/mneves75/weather-sunscreen-app).

## Publication checks

- On 30 December 2026 the App Store Connect API showed 1.0 ready for distribution and 1.2.3 in preparation. Builds 1 and 2 were expired. Validation found no 1.4.0 version record. Preserve the existing draft until the release owner reconciles it with 1.4.0. Confirm the assigned build number after signing.

- The Brazilian lookup on 29 December 2026 still returned version 1.0, iOS 15.1 and a website on `conhecendotudo.online` that returned NXDOMAIN. The issue tracker and the [candidate notice](https://github.com/mneves75/weather-sunscreen-app/blob/0236728e5a3877fd3af1f28c1e3454192b3eadba/assets/app_store/common/privacy-policy.md) both returned HTTP 200. After the v1.2.3 merge, the default branch served the 29 December 2026 notice for that version. Verify the actual text and dates before setting the store URLs.
- [Privacy policy](https://github.com/mneves75/weather-sunscreen-app/blob/main/assets/app_store/common/privacy-policy.md) must resolve to the revised version on the default branch. The old listing URL failed DNS checks.
- [Support](https://github.com/mneves75/weather-sunscreen-app/blob/main/SUPPORT.md) must be accessible. Never ask users to post coordinates or health information in public.
- Reconcile the App Privacy answers with the [actual service retention policy](https://open-meteo.com/en/terms) before publication. Check geocoding, IP logging and approximate location. Confirm the use satisfies the provider's terms.
- Verify localizations and current-device screenshots against the release binary. The live 1.0 listing and its screenshots describe an earlier product.
