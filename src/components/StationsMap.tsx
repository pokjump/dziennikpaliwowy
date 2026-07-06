"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface StationPoint {
    id: string;
    lat: number;
    lon: number;
    name: string;
}

interface StationsMapProps {
    origin: { lat: number; lon: number };
    stations: StationPoint[];
    selectedId?: string | null;
    onSelectStation?: (id: string) => void;
    height?: string;
}

export default function StationsMap({ origin, stations, selectedId, onSelectStation, height = "220px" }: StationsMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const markersRef = useRef<Record<string, L.Marker>>({});

    useEffect(() => {
        if (!mapRef.current) return;

        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
            mapInstanceRef.current = null;
        }

        const map = L.map(mapRef.current, { scrollWheelZoom: false, zoomControl: true });
        mapInstanceRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
        }).addTo(map);

        const originIcon = L.divIcon({
            html: '<div style="background:#0A84FF;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
            className: "",
        });

        L.marker([origin.lat, origin.lon], { icon: originIcon }).addTo(map);

        const stationIcon = (active: boolean) =>
            L.divIcon({
                html: `<div style="background:${active ? "#FF9F0A" : "#30D158"};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6],
                className: "",
            });

        markersRef.current = {};
        stations.forEach((s) => {
            const marker = L.marker([s.lat, s.lon], { icon: stationIcon(s.id === selectedId) })
                .addTo(map)
                .bindTooltip(s.name, { direction: "top" });
            if (onSelectStation) {
                marker.on("click", () => onSelectStation(s.id));
            }
            markersRef.current[s.id] = marker;
        });

        const allPoints: L.LatLngExpression[] = [[origin.lat, origin.lon], ...stations.map((s): L.LatLngExpression => [s.lat, s.lon])];
        const bounds = L.latLngBounds(allPoints);
        map.fitBounds(bounds, { padding: [30, 30], maxZoom: 15 });

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [origin.lat, origin.lon, stations]);

    useEffect(() => {
        Object.entries(markersRef.current).forEach(([id, marker]) => {
            marker.setIcon(
                L.divIcon({
                    html: `<div style="background:${id === selectedId ? "#FF9F0A" : "#30D158"};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>`,
                    iconSize: [12, 12],
                    iconAnchor: [6, 6],
                    className: "",
                })
            );
        });
    }, [selectedId]);

    return <div ref={mapRef} style={{ height, width: "100%" }} className="overflow-hidden rounded-[14px]" />;
}
