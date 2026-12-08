import { CircleMarker, MapContainer, Popup, TileLayer, useMapEvents } from "react-leaflet";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { API_URL } from "../auth/api.js";
import "leaflet/dist/leaflet.css";

const AVAILABILITY_LABELS = {
    available: "Available",
    unavailable: "Unavailable",
    pending: "Pending",
    borrowed: "Borrowed",
};

function ResourceMapImage({ image, title }) {
    if (!image) {
        return <div className="resource-image-placeholder" aria-hidden="true">Community share</div>;
    }
    const src = image.startsWith("http") ? image : `${API_URL}${image}`;
    return <img className="resource-image" src={src} alt={title} loading="lazy" decoding="async" />;
}

function LocationClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect({
                latitude: Number(event.latlng.lat.toFixed(6)),
                longitude: Number(event.latlng.lng.toFixed(6)),
            });
        },
    });
    return null;
}

export function LocationPickerMap({ origin, selected, onSelect }) {
    const center = origin
        ? [Number(origin.latitude), Number(origin.longitude)]
        : [20, 0];
    return (
        <div className="resource-location-picker-map">
            <MapContainer key={center.join(",")} center={center} zoom={origin ? 11 : 2} scrollWheelZoom>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationClickHandler onSelect={onSelect} />
                {selected && (
                    <CircleMarker
                        center={[selected.latitude, selected.longitude]}
                        radius={9}
                        pathOptions={{ color: "#176b43", fillColor: "#4ca96b", fillOpacity: 0.75 }}
                    />
                )}
            </MapContainer>
        </div>
    );
}

export function ResourceMap({ resources, origin }) {
    const mapped = resources.filter((resource) => (
        resource.map_latitude != null && resource.map_longitude != null
    ));
    const centerResource = mapped[0];
    const center = origin
        ? [Number(origin.latitude), Number(origin.longitude)]
        : centerResource
            ? [Number(centerResource.map_latitude), Number(centerResource.map_longitude)]
            : [20, 0];

    if (mapped.length === 0) {
        return (
            <div className="resource-empty resource-map-empty">
                <MapPin size={30} aria-hidden="true" />
                <h2>No mapped resources on this page</h2>
                <p>Listings without approximate coordinates remain available in list view.</p>
            </div>
        );
    }

    return (
        <section className="resource-map" aria-label="Map of shared resources">
            <MapContainer key={center.join(",")} center={center} zoom={origin || centerResource ? 11 : 2} scrollWheelZoom>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {mapped.map((resource) => (
                    <CircleMarker
                        key={resource.id}
                        center={[Number(resource.map_latitude), Number(resource.map_longitude)]}
                        radius={9}
                        pathOptions={{
                            color: resource.availability_status === "available" ? "#176b43" : "#7f8e83",
                            fillColor: resource.availability_status === "available" ? "#4ca96b" : "#a8b2aa",
                            fillOpacity: 0.8,
                        }}
                    >
                        <Popup>
                            <article className="resource-map-popup">
                                <div className="resource-map-popup-image">
                                    <ResourceMapImage
                                        image={resource.images?.[0]?.image}
                                        title={resource.title}
                                    />
                                </div>
                                <p className="resource-tile-category">{resource.category?.name || "Resource"}</p>
                                <Link className="resource-map-popup-title" to={`/resources/${resource.id}`}>
                                    {resource.title}
                                </Link>
                                <p>{[resource.location, resource.city, resource.state].filter(Boolean).join(", ")}</p>
                                <div className="resource-map-popup-meta">
                                    <span className={`resource-status status-${resource.availability_status}`}>
                                        {AVAILABILITY_LABELS[resource.availability_status] || resource.availability_status}
                                    </span>
                                    {resource.distance_km != null && <span>{resource.distance_km} km away</span>}
                                </div>
                            </article>
                        </Popup>
                    </CircleMarker>
                ))}
            </MapContainer>
            <p className="resource-map-privacy">
                Pins show an approximate area, not an exact pickup address. OpenStreetMap contributors provide map tiles.
            </p>
        </section>
    );
}
