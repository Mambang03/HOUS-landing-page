/* HOUS coverage map — MapLibre GL JS + OpenFreeMap */
(function () {
  'use strict';

  var section = document.getElementById('coverage');
  var mapElement = document.getElementById('housCoverageMap');
  var loading = document.getElementById('housCoverageMapLoading');
  if (!section || !mapElement) return;

  // Approximate Mont Kiara-area centre. Replace with the verified Laman Pak Midon pin
  // coordinates when the shortened Google Maps location has been resolved.
  var housLocation = [101.6500, 3.1700]; // [longitude, latitude]
  var mapStarted = false;

  function makeRadiusPolygon(center, radiusMetres, steps) {
    var coordinates = [];
    var earthRadius = 6378137;
    var latitude = center[1] * Math.PI / 180;
    var longitude = center[0] * Math.PI / 180;
    for (var i = 0; i <= steps; i++) {
      var bearing = (i / steps) * Math.PI * 2;
      var angularDistance = radiusMetres / earthRadius;
      var lat2 = Math.asin(
        Math.sin(latitude) * Math.cos(angularDistance) +
        Math.cos(latitude) * Math.sin(angularDistance) * Math.cos(bearing)
      );
      var lon2 = longitude + Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latitude),
        Math.cos(angularDistance) - Math.sin(latitude) * Math.sin(lat2)
      );
      coordinates.push([lon2 * 180 / Math.PI, lat2 * 180 / Math.PI]);
    }
    return {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [coordinates] }
    };
  }

  function initialiseMap() {
    if (mapStarted) return;
    if (!window.maplibregl) {
      if (loading) loading.textContent = 'Map library could not be loaded. Please refresh the page.';
      return;
    }
    mapStarted = true;

    var map = new maplibregl.Map({
      container: mapElement,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: housLocation,
      zoom: 12.2,
      attributionControl: true
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', function () {
      map.addSource('hous-coverage-radius', {
        type: 'geojson',
        data: makeRadiusPolygon(housLocation, 5000, 96)
      });
      map.addLayer({
        id: 'hous-coverage-fill',
        type: 'fill',
        source: 'hous-coverage-radius',
        paint: { 'fill-color': '#e84e0f', 'fill-opacity': 0.12 }
      });
      map.addLayer({
        id: 'hous-coverage-outline',
        type: 'line',
        source: 'hous-coverage-radius',
        paint: { 'line-color': '#f0783c', 'line-width': 2, 'line-opacity': 0.95 }
      });

      var markerElement = document.createElement('div');
      markerElement.className = 'hous-map-marker';
      markerElement.setAttribute('role', 'img');
      markerElement.setAttribute('aria-label', 'HOUS Laman Pak Midon location');

      var popup = new maplibregl.Popup({ offset: 18, closeButton: true, className: 'hous-map-popup' })
        .setHTML('<strong>HOUS — LAMAN PAK MIDON</strong><span>Mont Kiara, Kuala Lumpur · COMING SOON</span>');

      new maplibregl.Marker({ element: markerElement, anchor: 'center' })
        .setLngLat(housLocation)
        .setPopup(popup)
        .addTo(map);

      if (loading) loading.classList.add('is-hidden');
      map.resize();
    });

    map.on('error', function () {
      if (loading && !loading.classList.contains('is-hidden')) {
        loading.textContent = 'Map is temporarily unavailable. Please try again.';
      }
    });

    window.addEventListener('resize', function () { map.resize(); });
  }

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          initialiseMap();
          observer.disconnect();
        }
      });
    }, { rootMargin: '180px 0px', threshold: 0.01 });
    observer.observe(section);
  } else {
    initialiseMap();
  }
})();