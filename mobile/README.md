# Coworking Brasil — aplicativo Flutter

O aplicativo usa a API Laravel para consultar espaços, gerenciar favoritos e
avaliações, administrar locais e fazer reservas. Nos detalhes de um espaço que
aceita reservas, escolha a data e o horário no fuso do espaço e consulte a
disponibilidade e o preço antes de confirmar. Entre na sua conta para confirmar
ou abrir a aba **Reservas** na barra inferior. Lá, você pode copiar o voucher
quando a API disponibilizar um e cancelar reservas quando a opção estiver
disponível.

Inicie o [backend](../README.md#-como-executar-o-projeto-localmente)
antes de executar o app.

Quando um local não tem foto ou ela não carrega, a vitrine e os detalhes usam
uma imagem ilustrativa identificada como tal. Os
[créditos das imagens](../frontend/src/assets/workspaces/CREDITS.md) listam
os autores e a licença dos arquivos incluídos no app.

## Executar

Use o Flutter 3.50.1, a versão da CI. Na raiz do repositório:

```bash
cd mobile
flutter pub get
flutter devices
flutter run
```

No emulador Android, o app usa `http://10.0.2.2:8000/api` por padrão.
`10.0.2.2` aponta para o computador que executa o emulador. Em um aparelho
físico, use o IP do computador na mesma rede e confirme que a porta 8000
está acessível (no modo nativo, inicie o Laravel com `--host=0.0.0.0`):

```bash
flutter run --dart-define=API_URL=http://192.168.0.10:8000/api
```

Substitua o IP do exemplo pelo seu. Para usar uma API já publicada, passe a
URL HTTPS correspondente e mantenha o sufixo `/api`.

## APK Android

A CI disponibiliza o artefato `coworking-android-release`. Por padrão, o APK
usa a API local do emulador. Para apontar os builds da CI para a API hospedada,
configure a variável de repositório `MOBILE_API_URL` com a URL HTTPS da API.
Para gerar o APK localmente:

```bash
flutter build apk --release --dart-define=API_URL=https://seu-dominio.example/api
```

O arquivo é gerado em `build/app/outputs/flutter-apk/app-release.apk` com
assinatura de desenvolvimento, adequada para testes e não para a Play Store.
No Android release, HTTP sem TLS é permitido somente para `10.0.2.2` (emulador).

## Validar

No diretório `mobile`:

```bash
flutter analyze
flutter test
```
