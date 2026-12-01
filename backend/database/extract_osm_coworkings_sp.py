import argparse
import json
from collections import Counter
from pathlib import Path

import osmium
from shapely import from_wkb, make_valid
from shapely.geometry import Point
from shapely.strtree import STRtree

STATE_ID = 298204
KINDS = {"n": "node", "w": "way", "r": "relation"}


def coworking(tags):
    return tags.get("amenity") == "coworking_space" or tags.get("office") in ("coworking", "coworking_space")


def select_objects(source, target):
    candidates = osmium.FileProcessor(source).with_filter(osmium.filter.TagFilter(
        ("amenity", "coworking_space"), ("office", "coworking"), ("office", "coworking_space"),
        ("admin_level", "8"), ("ISO3166-2", "BR-SP"),
    ))
    with osmium.BackReferenceWriter(target, source, overwrite=True, relation_depth=4) as writer:
        for obj in candidates:
            if coworking(obj.tags) or (
                obj.is_relation()
                and (obj.id == STATE_ID or obj.tags.get("admin_level") == "8")
            ):
                writer.add(obj)


def locate_objects(target):
    factory = osmium.geom.WKBFactory()
    state = None
    municipalities = []
    objects = {}
    areas = {}
    relations = {}
    way_bounds = {}
    node_bounds = {}
    for obj in osmium.FileProcessor(target).with_locations().with_areas():
        tags = dict(obj.tags)
        if obj.is_area():
            key = ("way" if obj.from_way() else "relation", obj.orig_id())
            is_state = key == ("relation", STATE_ID)
            is_city = tags.get("admin_level") == "8" and tags.get("name") and not obj.from_way()
            if is_state or is_city or coworking(tags):
                polygon = make_valid(from_wkb(factory.create_multipolygon(obj)))
                if is_state:
                    if (tags.get("ISO3166-2"), tags.get("admin_level")) != ("BR-SP", "4"):
                        raise ValueError("State relation does not match BR-SP")
                    state = polygon
                elif is_city:
                    municipalities.append((tags["name"], polygon))
                else:
                    areas[key] = polygon.representative_point()
            continue

        kind = KINDS[obj.type_str()]
        if obj.is_node() and obj.location.valid():
            node_bounds[obj.id] = (obj.lon, obj.lat, obj.lon, obj.lat)
        elif obj.is_way():
            coords = [(n.lon, n.lat) for n in obj.nodes if n.location.valid()]
            if coords:
                lon, lat = zip(*coords)
                way_bounds[obj.id] = (min(lon), min(lat), max(lon), max(lat))
        elif obj.is_relation():
            relations[obj.id] = [(m.type, m.ref) for m in obj.members]

        if coworking(tags):
            objects[kind, obj.id] = tags

    if state is None or state.is_empty:
        raise ValueError("No complete São Paulo state boundary found in the extract")

    def bounds(kind, osm_id, visited):
        if kind == "n":
            return node_bounds.get(osm_id)
        if kind == "w":
            return way_bounds.get(osm_id)
        if osm_id in visited:
            return None
        members = [b for t, i in relations.get(osm_id, []) if (b := bounds(t, i, visited | {osm_id}))]
        if not members:
            return None
        x0, y0, x1, y1 = zip(*members)
        return min(x0), min(y0), max(x1), max(y1)

    cities = [(name, shape) for name, shape in municipalities if state.covers(shape.representative_point())]
    city_index = STRtree([shape for _, shape in cities])
    elements = []
    for (kind, osm_id), tags in sorted(objects.items()):
        extent = bounds(kind[0], osm_id, set())
        if extent is None:
            raise ValueError(f"No coordinates for {kind}/{osm_id}")
        x0, y0, x1, y1 = extent
        center = Point((x0 + x1) / 2, (y0 + y1) / 2)
        point = areas.get((kind, osm_id), center)
        if not state.covers(point):
            continue
        hits = city_index.query(point, predicate="covered_by")
        municipality = min((cities[i] for i in hits), key=lambda city: city[1].area, default=(None, None))[0]
        row = {"type": kind, "id": osm_id, "tags": tags}
        coordinates = {"lat": round(center.y, 7), "lon": round(center.x, 7)}
        row.update(coordinates if kind == "node" else {"center": coordinates})
        elements.append((row, municipality))
    return elements


def normalize(rows):
    for row, municipality in rows:
        tags = row["tags"]
        name = tags.get("name", "").strip()
        if not name:
            continue
        yield {
            "osm_type": row["type"],
            "osm_id": row["id"],
            "name": name,
            "street": tags.get("addr:street"),
            "number": tags.get("addr:housenumber"),
            "neighborhood": tags.get("addr:suburb"),
            "city": tags.get("addr:city"),
            "municipality": municipality,
            "zip_code": tags.get("addr:postcode"),
            "lat": row.get("center", row)["lat"],
            "lon": row.get("center", row)["lon"],
            "website": tags.get("website") or tags.get("contact:website"),
            "opening_hours": tags.get("opening_hours"),
            "phone": tags.get("phone") or tags.get("contact:phone"),
        }


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("source_url")
    parser.add_argument("intermediate", type=Path)
    parser.add_argument("raw", type=Path)
    parser.add_argument("normalized", type=Path)
    args = parser.parse_args()
    header = osmium.FileProcessor(args.source).header
    metadata = {
        "source": args.source_url,
        "timestamp": header.get("osmosis_replication_timestamp"),
        "state": "BR-SP",
        "boundary_relation": STATE_ID,
        "attribution": "Dados © colaboradores do OpenStreetMap",
        "license": "https://www.openstreetmap.org/copyright",
    }
    select_objects(args.source, args.intermediate)
    rows = locate_objects(args.intermediate)
    entries = list(normalize(rows))
    write_json(args.raw, {**metadata, "elements": [row for row, _ in rows]})
    write_json(args.normalized, {**metadata, "spaces": entries})
    print(f"{len(rows)} matching objects, {len(entries)} named")
    for city, count in Counter(row["municipality"] or row["city"] for row in entries).most_common(10):
        print(f"{city}: {count}")


if __name__ == "__main__":
    main()
