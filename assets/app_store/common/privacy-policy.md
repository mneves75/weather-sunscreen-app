# Weather Sunscreen privacy notice

Updated 29 December 2026 for version 1.4.0. [Português](#português)

## English

Weather Sunscreen shows weather and UV forecasts, local alerts and a sunscreen reminder. It does not require an account.

**Location and forecasts.** With foreground permission, the device supplies coordinates. On native platforms the operating system's geocoding service can receive the fix to identify a place. The app stores the last coordinates and available place details on the device. It can use that saved location for a forecast when a fresh fix is unavailable, including after permission is denied. The app marks saved locations.

The app requests forecasts over HTTPS from [Open-Meteo](https://open-meteo.com/en/terms). Version 1.4 rounds the coordinates to two decimal places before making that request. Open-Meteo receives your network IP address. Its policy states that troubleshooting logs may include geographic coordinates and are deleted after 90 days. Rounding reduces precision, but the location can still identify an area. Earlier versions may have sent more precise coordinates.

**Stored on your device.** Settings, language, skin preference, the most recent location, alerts, read status and timer information stay in local app storage. Version 1.4 does not send your skin selection or sunscreen application history to Open-Meteo. Native reminders use the operating system's notification service. Web timers run in the open page. If you choose to share an alert, the selected destination receives its contents.

**Your controls.** Change units, language, alerts and reminders in Settings. Clear the timer or delete selected messages in the app. Revoke location and notification permission in system or browser settings. Revocation stops new location fixes. To remove an already saved location and all other app records, clear app data or site storage. This also removes your local preferences and history. Device or browser backups are controlled by their respective providers.

**Contact.** Use the [project issue tracker](https://github.com/mneves75/weather-sunscreen-app/issues). Issues are public. Do not include location, health or other personal details.

## Português

O Weather Sunscreen mostra a previsão do tempo e do índice UV, alertas locais e um lembrete de protetor solar. O uso dispensa cadastro.

**Localização e previsão.** Com sua permissão, o aparelho fornece coordenadas durante o uso do app. No aplicativo nativo, o serviço de geocodificação do sistema pode receber a posição para identificar o lugar. O app guarda no aparelho as últimas coordenadas e os dados disponíveis do local. Quando uma nova posição não está disponível, inclusive após a recusa de permissão, o app pode consultar a previsão do local salvo. A interface identifica esse caso.

O app consulta o [Open-Meteo](https://open-meteo.com/en/terms) por HTTPS. A versão 1.4 arredonda as coordenadas para duas casas decimais antes do envio. O provedor recebe o endereço IP da conexão. Segundo a política do serviço, os registros de diagnóstico podem incluir coordenadas e são apagados após 90 dias. Mesmo arredondada, a posição identifica uma região. Versões anteriores podem ter enviado coordenadas mais precisas.

**Dados locais.** O app guarda preferências, idioma, tipo de pele, último local, alertas, estado de leitura e dados do lembrete no dispositivo. A versão 1.4 não envia o tipo de pele nem o histórico de aplicação ao Open-Meteo. Os lembretes nativos usam o sistema de notificações do aparelho. Na web, o temporizador funciona na página aberta. Se você compartilhar um alerta, o destino escolhido receberá o conteúdo.

**Suas escolhas.** Altere unidades, idioma, alertas e lembretes nos Ajustes. É possível limpar o temporizador e excluir mensagens selecionadas. Revogue as permissões de localização e notificações no sistema ou navegador. A revogação impede novas leituras de posição. Para remover o local salvo e os demais registros, limpe os dados do aplicativo ou do site. Isso também remove o histórico e as preferências locais. Cópias de segurança dependem do sistema ou navegador.

**Contato.** Use a [página do projeto](https://github.com/mneves75/weather-sunscreen-app/issues). As publicações no projeto são públicas. Não envie localização, informações de saúde ou outros dados pessoais.
