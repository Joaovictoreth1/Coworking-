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
