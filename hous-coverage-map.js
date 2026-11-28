/* HOUS coverage map — responsive editorial layout + selectable radius */
(function () {
  'use strict';
  var section=document.getElementById('coverage');
  var mapElement=document.getElementById('housCoverageMap');
  var loading=document.getElementById('housCoverageMapLoading');
  if(!section||!mapElement)return;

  // Approximate Mont Kiara centre pending verification of the exact Google Maps pin.
  var housLocation=[101.6500,3.1700];
  var mapStarted=false;
  var map=null;
  var selectedRadius=5;
  var radiusSourceId='hous-coverage-radius';

  function makeCircle(center,radiusKm,steps){
    var coords=[],earth=6378137,lat=center[1]*Math.PI/180,lon=center[0]*Math.PI/180,angular=(radiusKm*1000)/earth;
    for(var i=0;i<=steps;i++){
      var bearing=i/steps*Math.PI*2;
      var lat2=Math.asin(Math.sin(lat)*Math.cos(angular)+Math.cos(lat)*Math.sin(angular)*Math.cos(bearing));
      var lon2=lon+Math.atan2(Math.sin(bearing)*Math.sin(angular)*Math.cos(lat),Math.cos(angular)-Math.sin(lat)*Math.sin(lat2));
      coords.push([lon2*180/Math.PI,lat2*180/Math.PI]);
    }
    return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[coords]}};
  }

  function setRadius(km){
    selectedRadius=km;
    var buttons=document.querySelectorAll('.coverage-radius-option');
    buttons.forEach(function(button){
      var active=Number(button.getAttribute('data-radius'))===km;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',active?'true':'false');
    });
    if(!map||!map.getSource(radiusSourceId))return;
    map.getSource(radiusSourceId).setData(makeCircle(housLocation,km,128));
    var innerOne=km*.36,innerTwo=km*.68;
    map.getSource('hous-inner-ring-one').setData(makeCircle(housLocation,innerOne,128));
    map.getSource('hous-inner-ring-two').setData(makeCircle(housLocation,innerTwo,128));
    map.getSource('hous-inner-ring-one-fill').setData(makeCircle(housLocation,innerOne,128));
    var zoom=km===3?12.6:(km===5?12.05:11.25);
    map.flyTo({center:housLocation,zoom:zoom,duration:650,essential:true});
  }

  function addAreaLabel(name,coordinates,sub){
    var el=document.createElement('div');
    el.className='coverage-map-pin-label';
    el.innerHTML='<span>'+(sub?'<span class="coverage-map-pin-sub">'+name+'</span><br>'+sub:name)+'</span>';
    new maplibregl.Marker({element:el,anchor:'left'}).setLngLat(coordinates).addTo(map);
  }

  function initialise(){
    if(mapStarted)return;
    if(!window.maplibregl){if(loading)loading.textContent='MAP COULD NOT LOAD — PLEASE REFRESH';return;}
    mapStarted=true;
    map=new maplibregl.Map({
      container:mapElement,
      style:'https://tiles.openfreemap.org/styles/dark',
      center:housLocation,
      zoom:12.05,
      attributionControl:true,
      cooperativeGestures:true
    });
    map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
    map.on('load',function(){
      var initial=makeCircle(housLocation,selectedRadius,128);
      map.addSource(radiusSourceId,{type:'geojson',data:initial});
      map.addLayer({id:'hous-coverage-fill',type:'fill',source:radiusSourceId,paint:{'fill-color':'#ff9200','fill-opacity':0.19}});
      map.addLayer({id:'hous-coverage-outline',type:'line',source:radiusSourceId,paint:{'line-color':'#ff9900','line-width':2.2,'line-opacity':1}});
      map.addSource('hous-inner-ring-one',{type:'geojson',data:makeCircle(housLocation,1.8,128)});
      map.addSource('hous-inner-ring-two',{type:'geojson',data:makeCircle(housLocation,3.4,128)});
      map.addLayer({id:'hous-inner-ring-one-line',type:'line',source:'hous-inner-ring-one',paint:{'line-color':'#ff9900','line-width':1.4,'line-opacity':.5}});
      map.addLayer({id:'hous-inner-ring-two-line',type:'line',source:'hous-inner-ring-two',paint:{'line-color':'#ff9900','line-width':1.4,'line-opacity':.45}});
      map.addSource('hous-inner-ring-one-fill',{type:'geojson',data:makeCircle(housLocation,1.8,128)});
      map.addLayer({id:'hous-inner-ring-one-fill-layer',type:'fill',source:'hous-inner-ring-one-fill',paint:{'fill-color':'#ff9200','fill-opacity':.08}});
      var marker=document.createElement('div');
      marker.className='hous-map-marker';
      marker.setAttribute('role','button');
      marker.setAttribute('aria-label','HOUS first outlet — Coming soon, Mont Kiara');
      marker.innerHTML='<span class="hous-map-marker-dot"></span><span class="hous-map-marker-label">COMING SOON</span><span class="hous-map-marker-area">MONT KIARA</span>';
      var popup=new maplibregl.Popup({offset:24,className:'hous-map-popup'}).setHTML('<strong>COMING SOON</strong><span>HOUS FIRST OUTLET · MONT KIARA</span>');
      new maplibregl.Marker({element:marker,anchor:'center'}).setLngLat(housLocation).setPopup(popup).addTo(map);
      addAreaLabel('KOTA DAMANSARA',[101.592,3.155]);
      addAreaLabel('DAMANSARA',[101.625,3.135]);
      addAreaLabel('TTDI',[101.630,3.142]);
      addAreaLabel('BANGSAR',[101.668,3.128]);
      addAreaLabel('KLCC',[101.711,3.157]);
      addAreaLabel('TRX',[101.718,3.145]);
      document.querySelectorAll('.coverage-radius-option').forEach(function(button){
        button.addEventListener('click',function(){setRadius(Number(button.getAttribute('data-radius')));});
      });
      if(loading)loading.classList.add('is-hidden');
      requestAnimationFrame(function(){map.resize();});
    });
    map.on('error',function(){if(loading&&!loading.classList.contains('is-hidden'))loading.textContent='MAP TEMPORARILY UNAVAILABLE';});
    window.addEventListener('resize',function(){map.resize();});
  }

  if('IntersectionObserver'in window){
    var observer=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){if(entry.isIntersecting){initialise();observer.disconnect();}});
    },{rootMargin:'160px 0px',threshold:.01});
    observer.observe(section);
  }else initialise();
})();