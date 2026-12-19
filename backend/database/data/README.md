# Coworkings de São Paulo — OpenStreetMap

**Dados © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright),
disponíveis sob a [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).**

`osm_coworkings_sp.raw.json` contém os objetos e tags do extrato do [Geofabrik](https://download.geofabrik.de/),
filtrados pelo limite de São Paulo (relação OSM 298204, `BR-SP`, nível administrativo 4) e
pelas tags `amenity=coworking_space`, `office=coworking` ou `office=coworking_space`.
`osm_coworkings_sp.json` contém os objetos com nome e os dados usados pelo seeder.
O município, quando identificado, vem dos limites municipais no mesmo extrato.
O catálogo cobre o que estava mapeado nessa fonte, não todos os estabelecimentos existentes.

Para regenerar, instale `osmium` e `shapely` em um ambiente Python e execute a partir da raiz do repositório:

```sh
python backend/database/extract_osm_coworkings_sp.py \
  /caminho/sudeste.osm.pbf 'URL-do-extrato-versionado' /caminho/objetos-selecionados.osm.pbf \
  backend/database/data/osm_coworkings_sp.raw.json backend/database/data/osm_coworkings_sp.json
```

Não versione arquivos PBF. Após migrar, com um administrador cadastrado e o catálogo original importado:

```sh
php artisan db:seed --class=OsmCoworkingsSpSeeder --force
```

## Catálogo ampliado

`catalog_sp.json` reúne registros curados, registros derivados do OSM e novas unidades
consultadas nas páginas dos operadores. Cada consulta verificada registra a URL, a data e
os campos a que se aplica. Os registros somente OSM não confirmam atendimento atual.
Os preços indisponíveis não são estimados. O conjunto `retired` guarda os fechamentos
confirmados para desativar os cadastros existentes sem apagar histórico.

Após migrar e cadastrar um administrador, rode:

```sh
php artisan db:seed --class=CatalogEnrichmentSeeder --force
```

Esse comando inclui as unidades anteriores; não é preciso executar os seeders legados.
Ao editar a fonte, copie a projeção `spaces` para `frontend/src/lib/staticSpaces.json`
(os contextos Docker do backend e do frontend são separados). As fotos locais e seus
créditos ficam em `frontend/src/assets/workspaces/`. Cadastros publicados fora do catálogo
curado podem continuar fornecendo fotografias pelo endpoint de fotos.
