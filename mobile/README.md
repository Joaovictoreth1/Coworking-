# Coworking Brasil — aplicativo Flutter

O aplicativo usa a API Laravel para consultar espaços, gerenciar favoritos e
fazer reservas. Nos detalhes de um espaço que aceita reservas, escolha a data
e o horário no fuso do espaço e consulte a disponibilidade e o preço antes de
confirmar. Entre na sua conta para confirmar ou abrir **Minhas reservas** no
menu da conta. Lá, você pode copiar o voucher quando a API disponibilizar um e
cancelar reservas quando a opção estiver disponível.

Inicie o [backend](../README.md#-como-executar-o-projeto-localmente)
antes de executar o app.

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

## Validar

No diretório `mobile`:

```bash
flutter analyze
flutter test
```
