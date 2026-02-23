"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

function decodePolyline(encoded: string): [number, number][] {
    const points: [number, number][] = [];
    let index = 0;
    let lat = 0;
    let lng = 0;

    while (index < encoded.length) {
        let b: number;
        let shift = 0;
        let result = 0;

        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);

        const dlat = result & 1 ? ~(result >> 1) : result >> 1;
        lat += dlat;

        shift = 0;
        result = 0;

        do {
            b = encoded.charCodeAt(index++) - 63;
            result |= (b & 0x1f) << shift;
            shift += 5;
        } while (b >= 0x20);

        const dlng = result & 1 ? ~(result >> 1) : result >> 1;
        lng += dlng;

        points.push([lat / 1e5, lng / 1e5]);
    }

    return points;
}

interface TripMapProps {
    startCoords: { lat: number; lng: number };
    endCoords: { lat: number; lng: number };
    waypoints?: { lat: number; lng: number }[];
    routeGeometry?: string;
    height?: string;
}

export default function TripMap({
    startCoords,
    endCoords,
    waypoints,
    routeGeometry,
    height = "300px",
}: TripMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);

    useEffect(() => {
        if (!mapRef.current) return;

        if (mapInstanceRef.current) {
            mapInstanceRef.current.remove();
            mapInstanceRef.current = null;
        }

        const map = L.map(mapRef.current, {
            scrollWheelZoom: false,
            zoomControl: true,
        });

        mapInstanceRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 18,
        }).addTo(map);

        const startIcon = L.divIcon({
            html: '<div style="background:#10b981;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
            className: "",
        });

        const endIcon = L.divIcon({
            html: '<div style="background:#ef4444;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
            className: "",
        });

        const waypointIcon = L.divIcon({
            html: '<div style="background:#3b82f6;width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
            iconSize: [12, 12],
            iconAnchor: [6, 6],
            className: "",
        });

        L.marker([startCoords.lat, startCoords.lng], { icon: startIcon }).addTo(map);
        L.marker([endCoords.lat, endCoords.lng], { icon: endIcon }).addTo(map);

        if (waypoints && waypoints.length > 0) {
            waypoints.forEach((wp) => {
                L.marker([wp.lat, wp.lng], { icon: waypointIcon }).addTo(map);
            });
        }

        if (routeGeometry) {
            const routePoints = decodePolyline(routeGeometry);
            const polyline = L.polyline(routePoints, {
                color: "#10b981",
                weight: 4,
                opacity: 0.8,
            }).addTo(map);
            map.fitBounds(polyline.getBounds(), { padding: [30, 30] });
        } else {
            const allPoints: L.LatLngExpression[] = [
                [startCoords.lat, startCoords.lng],
                [endCoords.lat, endCoords.lng],
            ];
            if (waypoints) {
                waypoints.forEach((wp) => allPoints.push([wp.lat, wp.lng]));
            }
            const bounds = L.latLngBounds(allPoints);
            map.fitBounds(bounds, { padding: [30, 30] });
        }

        return () => {
            if (mapInstanceRef.current) {
                mapInstanceRef.current.remove();
                mapInstanceRef.current = null;
            }
        };
    }, [startCoords, endCoords, waypoints, routeGeometry]);

    return (
        <div
            ref={mapRef}
            style={{ height, width: "100%" }}
            className="rounded-lg overflow-hidden border border-border"
        />
    );
}
