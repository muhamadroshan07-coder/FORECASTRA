/* FORECASTRA v2 — Quantum Minds. Client code; secret API keys remain on the server. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STUDENT_PLAN_FEATURE_PAGES = new Set(['Ensemble Forecasting','Flood Inundation Mapping','Multi-Hazard Interaction','Environmental Digital Twin','Research Projects','Infrastructure Intelligence','What-If Scenario Lab','Interactive Timeline','Scientific Reports','College Workspace']);
  const FREE_DAILY_LIMITS = Object.freeze({locationSearches:15,historicalQueries:5,datasetUploads:3,reportExports:3});
  const state = {
    page: 'Overview',
    location: {name:'Chennai, Tamil Nadu, India',lat:13.0827,lon:80.2707},
    config: {}, activeAIProvider: 'unknown', weather: null, weatherFetchedAt: null, weatherRefreshError: null, weatherCacheUsed: false, weatherSources: null, weatherSourcesFetchedAt: null, weatherSourcesError: null, archive: null, elevation: null, ocean: null, oceanFetchedAt: null, oceanError: null, tsunamiCheck: null, oceanOfficial: null, oceanQuakes: [], oceanQuakesFetchedAt: null,
    viewer: null, waterloggingNative360:null, waterloggingMapillaryViewer:null, waterloggingMapillaryScriptPromise:null, waterloggingMapillaryRequestToken:0, waterloggingMapillaryCandidates:[], waterloggingKarta360RequestToken:0, waterloggingKarta360Candidates:[], waterloggingPanoramaxCandidates:[], waterloggingCaptureInventoryRequestToken:0, waterloggingPanoramaDbPromise:null, waterloggingStreetData:null, waterloggingStreetDataLocationKey:null, waterloggingStreetDataRequestToken:0, radarLayer: null, charts: {}, dataset: null, weatherDocument: null,
    trafficLastResult: null,
    trafficContext:null,trafficHistory:null,trafficContextLoading:false,trafficContextLocationKey:null,trafficContextError:null,trafficHistoryError:null,trafficFetchedAt:null,trafficRouteResult:null,
    trafficIndiaMap:null,trafficIndiaLayers:null,trafficIndiaCityData:[],trafficIndiaCityDataFetchedAt:null,trafficLocationDetails:null,
    notifications: [], chat: [], recognition: null, officialAlerts: [], tamilWarningMeta: null, researchStationLocationKey: null, weatherLocationKey: null, forecastArchive: null, forecastArchiveError: null, forecastArchiveLoading: false, forecastArchiveRequestKey: null, forecastArchiveLocationKey: null, thermalMap: null, thermalOverlay: null, thermalBaseLayer: null, thermalStreetLayer: null, thermalLocationMarker: null, thermalLayerControl: null, thermalSelectedProduct: 'MODIS_Terra_Land_Surface_Temp_Day', thermalImageStatus: 'Map initialisation pending', thermalRequestToken: 0, thermalAuxiliaryEnabled: {}, thermalAuxiliaryLayers: {}, globeLayerEnabled: {}, globeOverlayLayers: {}, globeLayerRequests: {}, radarRequestToken: 0, intelMaps: [], waterloggingCycloneEvent:'latest', waterloggingRainMode:'forecast', waterloggingRainModeFallback:false, waterloggingRainDurationHours:4, waterloggingRainIntensityMmHr:0.7, waterloggingRunoffCoefficient:0.65, waterloggingInfiltrationCapacityMmPerHour:5, waterloggingDrainageCapacityMmPerHour:5, waterloggingInitialWaterDepthMm:0, waterloggingPondedDepthMm:0, waterloggingWaterModelResult:null, waterloggingDepthAnalysis:null, waterloggingVisualWaterEnabled:true, waterloggingAIAnalysisBusy:false, waterloggingFloodSimulationEnabled:true, waterloggingCycloneEvidenceRequestToken:0, intelHubData: null, intelHubFetchedAt: null, intelHubError: null, riverIntelData: null, floodIntelData: null, infrastructureIntelData: null, radarFrames: [], radarOverlay: null, ensembleData: null,
    cycloneRecords: [], cycloneSources: [], cycloneFetchedAt: null, cycloneOffline: false, cycloneMode: 'current',
    hazardRecords: [], hazardSources: [], hazardFetchedAt: null, hazardOffline: false, hazardFrom: null, hazardTo: null,
    listening: false, talkMode: false, aiBusy: false, dailyUsage: null, responseDepth: 'standard', dailyUsageRequestId: 0, studentPlusAccess:false,
    freeUsageDay:null, freeUsageCounts:{},
    supabase: null, authSession: null, authSubscription: null, ownerPreviewAccess:false, ownerPreviewAuthLoading:true, ownerPreviewAuthEmail:null, ownerPreviewAuthStatus:'checking', ownerPreviewAuthError:null, appStarted: false, globalFeedsLoading: false, globalFeedsFetchedAt: null, airQuality: null, airQualityFetchedAt: null, airQualityError: null, airQualityLocationKey: null, airQualityLoading: false, supabaseConversationId: null, researchOwnerToken: null, researchHistoryLoading: false, scienceReadiness: null, scienceReadinessLoading: false, scienceReadinessError: null, alertMetrics: { available:false, complete:false, red:0, orange:0, total:0, pastRain:null, nextRain:null, maxWind:null, antecedent72Rain:null, forecast24MaxRain:null, peakForecastHourly:null, soilMoistureTop:null, soilMoistureSub:null, floodScreeningScore:null, floodScreeningClass:'UNAVAILABLE', rainfall24Score:null, hourlyBurstScore:null },
    settings: { units: 'metric', voice: true, autoSpeak: true, speechVoice: 'auto-female-en-IN', forecastDays: 7, language: 'en' }
  };

  const FORECASTRA_HOME_LOCATION_KEY='forecastra-home-location-v1';
  const FORECASTRA_HOME_STREETVIEW_KEY='forecastra-home-streetview-v1';
  state.homeLocation=null;
  function readPrivateHomeLocation(){
    try{
      const value=JSON.parse(localStorage.getItem(FORECASTRA_HOME_LOCATION_KEY)||'null');
      if(!value||!Number.isFinite(Number(value.lat))||!Number.isFinite(Number(value.lon)))return null;
      return {lat:Number(value.lat),lon:Number(value.lon),name:'Home · Valasaravakkam, Chennai'};
    }catch{return null;}
  }
  function parsePrivateGoogleStreetViewEmbed(value){
    try{
      const url=new URL(value);
      if(url.protocol!=='https:'||!['www.google.com','google.com'].includes(url.hostname)||url.pathname!=='/maps/embed')return null;
      const pb=url.searchParams.get('pb')||'';
      const pano=pb.match(/!1s([^!]+)/);
      const readNumber=marker=>{
        const match=pb.match(new RegExp('!'+marker+'(-?\\d+(?:\\.\\d+)?)'));
        return match?Number(match[1]):null;
      };
      const panoLat=readNumber('1d'),panoLon=readNumber('2d');
      if(!pano||!Number.isFinite(panoLat)||!Number.isFinite(panoLon))return null;
      return {panoId:pano[1],panoLat,panoLon,heading:readNumber('3f'),pitch:readNumber('4f'),fov:readNumber('5f'),embedUrl:url.toString()};
    }catch{return null;}
  }
  function initializePrivateHomeFromUrl(){
    try{
      const params=new URLSearchParams(window.location.search);
      const embed=params.get('setHome360');
      if(embed){
        const panorama=parsePrivateGoogleStreetViewEmbed(embed);
        const suppliedHome=(params.get('home')||'').split(',').map(Number);
        const useSupplied=suppliedHome.length===2&&Number.isFinite(suppliedHome[0])&&Number.isFinite(suppliedHome[1]);
        const homeLat=useSupplied?suppliedHome[0]:panorama?.panoLat;
        const homeLon=useSupplied?suppliedHome[1]:panorama?.panoLon;
        if(panorama&&Number.isFinite(homeLat)&&Number.isFinite(homeLon)){
          localStorage.setItem(FORECASTRA_HOME_LOCATION_KEY,JSON.stringify({lat:homeLat,lon:homeLon}));
          localStorage.setItem(FORECASTRA_HOME_STREETVIEW_KEY,JSON.stringify(panorama));
          params.delete('setHome360');params.delete('home');
          const remaining=params.toString();
          history.replaceState({},document.title,window.location.pathname+(remaining?'?'+remaining:'')+window.location.hash);
        }
      }
    }catch(error){console.warn('Private Home location could not be restored from this link:',error?.message||error);}
    const home=readPrivateHomeLocation();
    if(home)state.homeLocation=home;
    return home;
  }
  function clearPrivateHomeStreetView(){
    const frame=$('waterloggingHomeStreetViewFrame');
    if(frame){frame.hidden=true;frame.removeAttribute('src');}
  }
  function loadPrivateHomeStreetView(expectedKey=native360LocationKey()){
    const home=state.homeLocation;
    let panorama=null;
    try{panorama=JSON.parse(localStorage.getItem(FORECASTRA_HOME_STREETVIEW_KEY)||'null');}catch{}
    if(!home||!panorama?.embedUrl||!expectedKey)return false;
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon))return false;
    if(waterloggingDistanceMeters({lat,lon},{lat:home.lat,lon:home.lon})>100)return false;
    destroyWaterloggingMapillaryViewer();
    clearPrivateHomeStreetView();
    const frame=$('waterloggingHomeStreetViewFrame'),canvas=$('waterloggingNative360Canvas');
    if(!frame)return false;
    frame.src=panorama.embedUrl;frame.hidden=false;
    if(canvas)canvas.hidden=true;
    updateWaterloggingNative360Depth();
    const empty=$('waterloggingNative360Empty');if(empty)empty.hidden=true;
    const label=$('waterloggingNative360ModeLabel');
    if(label)label.textContent='YOUR SAVED HOME · GOOGLE STREET VIEW 360°';
    const source=$('waterloggingNative360Source');
    if(source){source.textContent='Private Home panorama · saved only in this browser. Imagery supplied by Google Maps Street View.';source.hidden=false;}
    native360SetStatus('Your saved Home Street View panorama is open. Drag inside the panorama to look around; use the Home button to return here later.');
    return true;
  }

  const I18N = {
    ta: {
      'Sign in with Google':'Google மூலம் உள்நுழைக','Sign out':'வெளியேறு','FREE ACCESS':'இலவச அணுகல்','LIMITED ACCESS':'வரையறுக்கப்பட்ட அணுகல்','OWNER ACCESS':'உரிமையாளர் அணுகல்','Student Plus · 5 advanced modules':'Student Plus · 5 மேம்பட்ட கருவிகள்','Student Plus · Limited Preview':'Student Plus · வரையறுக்கப்பட்ட முன்னோட்டம்','ANSWER DEPTH':'பதில் விளக்கத்தின் ஆழம்','Quick':'விரைவு','Standard':'நிலையான','Deep analysis':'ஆழமான பகுப்பாய்வு','AI depth assessment':'AI ஆழ மதிப்பீடு',
      'Owner access active · no daily Research AI or advanced-graph cap.':'உரிமையாளர் அணுகல் செயல்பாட்டில் உள்ளது · Research AI மற்றும் மேம்பட்ட வரைபடங்களுக்கு தினசரி வரம்பில்லை.',
      'Limited access · 10 AI questions/day · 3 AI graphs/day · 15 location searches/day · 5 archive queries/day · 3 uploads/day · 3 report exports/day.':'வரையறுக்கப்பட்ட அணுகல் · நாளுக்கு 10 AI கேள்விகள் · 3 AI வரைபடங்கள் · 15 இடத் தேடல்கள் · 5 வரலாற்றுத் தரவுத் தேடல்கள் · 3 பதிவேற்றங்கள் · 3 அறிக்கை ஏற்றுமதிகள்.',
      'Limited access · 10 Research AI questions/day · 3 AI advanced graphs/day · resets at midnight IST.':'வரையறுக்கப்பட்ட அணுகல் · நாளுக்கு 10 Research AI கேள்விகள் · 3 AI மேம்பட்ட வரைபடங்கள் · இந்திய நேரப்படி நள்ளிரவில் மீட்டமைக்கப்படும்.',
      'Free access · 10 AI questions/day · 3 AI graphs/day · 15 location searches/day · 5 archive queries/day · 3 uploads/day · 3 report exports/day.':'இலவச அணுகல் · நாளுக்கு 10 AI கேள்விகள் · 3 AI வரைபடங்கள் · 15 இடத் தேடல்கள் · 5 வரலாற்றுத் தரவுத் தேடல்கள் · 3 பதிவேற்றங்கள் · 3 அறிக்கை ஏற்றுமதிகள்.',
      'Free access · 10 Research AI questions/day · 3 advanced graphs/day · resets at midnight IST.':'இலவச அணுகல் · நாளுக்கு 10 Research AI கேள்விகள் · 3 மேம்பட்ட வரைபடங்கள் · இந்திய நேரப்படி நள்ளிரவில் மீட்டமைக்கப்படும்.',
      'Signed in with Google · click to sign out':'Google மூலம் உள்நுழைந்துள்ளீர்கள் · வெளியேற கிளிக் செய்யவும்',
      'Sign in with Google to link daily Research AI usage to your account':'தினசரி Research AI பயன்பாட்டை உங்கள் கணக்குடன் இணைக்க Google மூலம் உள்நுழைக',
      'OPERATIONS':'செயல்பாடுகள்','OBSERVATION':'கண்காணிப்பு','ANALYSIS':'பகுப்பாய்வு','RESEARCH':'ஆராய்ச்சி','ADVANCED MONITORING':'மேம்பட்ட கண்காணிப்பு','HAZARD RESEARCH':'பேரிடர் ஆராய்ச்சி','SPATIAL RESEARCH':'இடவியல் ஆராய்ச்சி','MOBILITY & RESPONSE':'போக்குவரத்து மற்றும் பதிலளிப்பு','SYSTEM':'அமைப்பு',
      'Overview':'மேலோட்டம்','Global Intelligence':'உலகளாவிய நுண்ணறிவு','3D Earth':'3D பூமி','Forecast':'முன்னறிவிப்பு','Weather':'வானிலை','Rainfall':'மழைப்பொழிவு','Flood Intelligence':'வெள்ள நுண்ணறிவு','Ocean & Tsunami':'கடல் மற்றும் சுனாமி','Thermal Satellite':'வெப்ப செயற்கைக்கோள்','Cyclone Tracking':'புயல் கண்காணிப்பு','Climate Analytics':'காலநிலை பகுப்பாய்வு','Disaster Monitoring':'பேரிடர் கண்காணிப்பு','Historical Explorer':'வரலாற்று தரவு ஆய்வு','Research AI':'ஆராய்ச்சி AI','Data Laboratory':'தரவு ஆய்வகம்','Reports':'அறிக்கைகள்','Research Projects':'ஆய்வுத் திட்டங்கள்','College Workspace':'கல்லூரி பணியிடம்','Event Intelligence':'நிகழ்வு நுண்ணறிவு','Weather Radar':'வானிலை ரேடார்','Ensemble Forecasting':'பல மாதிரி முன்னறிவிப்பு','Weather Station Network':'வானிலை நிலைய வலைப்பின்னல்','Flood Inundation Mapping':'வெள்ளப் பரவல் வரைபடம்','Waterlogging & Stagnant Water':'நீர்த்தேக்கம் மற்றும் தேங்கிய நீர்','Landslide Susceptibility Screening':'நிலச்சரிவு சாத்தியக்கூறு ஆய்வு','River Intelligence':'நதி நுண்ணறிவு','Multi-Hazard Interaction':'பல பேரிடர் தொடர்புகள்','Forecast Validation Centre':'முன்னறிவிப்பு சரிபார்ப்பு மையம்','Infrastructure Intelligence':'உள்கட்டமைப்பு நுண்ணறிவு','Environmental Digital Twin':'சுற்றுச்சூழல் டிஜிட்டல் இரட்டை','What-If Scenario Lab':'என்ன ஆகும்? சூழ்நிலை ஆய்வகம்','Interactive Timeline':'ஊடாடும் காலவரிசை','Scientific Reports':'அறிவியல் அறிக்கைகள்','Traffic Impact':'போக்குவரத்து பாதிப்பு','Notification':'அறிவிப்புகள்','API Management':'API மேலாண்மை','Settings':'அமைப்புகள்','Show Student Plus':'Student Plus கருவிகளைக் காட்டு','Hide Student Plus':'Student Plus கருவிகளை மறை','Collapse':'சுருக்கு','MADE BY QUANTUM MINDS':'குவாண்டம் மைண்ட்ஸ் உருவாக்கியது',
      'Ask Research AI':'ஆராய்ச்சி AI-யிடம் கேள்','Search location…':'இடத்தைத் தேடு…','Choose language':'மொழியைத் தேர்ந்தெடு','LANGUAGE':'மொழி','Weather overview':'வானிலை மேலோட்டம்','Atmospheric conditions and the seven-day outlook for your selected location.':'தேர்ந்தெடுத்த இடத்தின் வளிமண்டல நிலைகளும் அடுத்த ஏழு நாட்களுக்கான முன்னறிவிப்பும்.',
      'CURRENT CONDITIONS':'தற்போதைய நிலைகள்','Current conditions':'தற்போதைய நிலைகள்','WIND STATUS':'காற்றின் நிலை','DAYLIGHT WINDOW':'பகல் நேரம்','LOCAL TIME':'உள்ளூர் நேரம்','SUNRISE':'சூரிய உதயம்','SUNSET':'சூரிய அஸ்தமனம்','Feels like':'உணரப்படும் வெப்பநிலை','Relative humidity':'சார்பு ஈரப்பதம்','Selected location':'தேர்ந்தெடுத்த இடம்','PRECIPITATION':'மழைப்பொழிவு','HUMIDITY':'ஈரப்பதம்','WIND':'காற்று','TODAY\'S HIGH / LOW':'இன்றைய அதிகபட்சம் / குறைந்தபட்சம்','Cross-module research':'தொகுதி இணைந்த ஆராய்ச்சி','Ask in everyday English. Research AI can bring together relevant weather, flood, river, infrastructure, cyclone, air-quality and historical evidence when those sources are available, and explain what is missing.':'வானிலை, வெள்ளம், நதி, உள்கட்டமைப்பு, புயல், காற்றுத் தரம் மற்றும் வரலாற்றுத் தரவுகளை இணைத்து எளிய மொழியில் விளக்க ஆராய்ச்சி AI உதவும். கிடைக்காத ஆதாரங்களையும் அது தெளிவுபடுத்தும்.',
      'Start a research conversation':'ஆராய்ச்சி உரையாடலைத் தொடங்கு','Analyse uploaded data':'பதிவேற்றிய தரவைப் பகுப்பாய்வு செய்','OFFICIAL WARNING FEED':'அதிகாரப்பூர்வ எச்சரிக்கை ஊட்டம்','Area-matched alerts':'இடத்திற்குப் பொருந்தும் எச்சரிக்கைகள்','Checking official alert records…':'அதிகாரப்பூர்வ எச்சரிக்கை பதிவுகளைச் சரிபார்க்கிறது…','HYDROLOGICAL CONTEXT':'நீரியல் சூழல்','Nearest river station':'அருகிலுள்ள நதி அளவீட்டு நிலையம்','Searching nearby river stations…':'அருகிலுள்ள நதி நிலையங்களைத் தேடுகிறது…','SHORT-RANGE PRECIPITATION':'குறுகியகால மழைப்பொழிவு','Rain next 24 hours':'அடுத்த 24 மணி நேர மழை','Checking hourly forecast…':'மணிநேர முன்னறிவிப்பைச் சரிபார்க்கிறது…','A total is shown only when all 24 hourly values are present.':'24 மணிநேரத்திற்கான அனைத்து மதிப்புகளும் கிடைத்தால் மட்டுமே மொத்தம் காட்டப்படும்.',
      'WORKSPACE NAVIGATION':'பணியிட வழிசெலுத்தல்','Explore detail pages':'விரிவான பக்கங்களைப் பாருங்கள்','QUICK LINKS':'விரைவு இணைப்புகள்','Flood & River':'வெள்ளம் மற்றும் நதி','FORECAST OUTLOOK':'முன்னறிவிப்பு பார்வை','Next seven days':'அடுத்த ஏழு நாட்கள்','Full forecast':'முழு முன்னறிவிப்பு','INTRADAY TREND':'நாளுக்குள் ஏற்படும் மாற்றம்','Temperature movement':'வெப்பநிலை மாற்றம்','LATITUDE':'அட்சரேகை','LONGITUDE':'தீர்க்கரேகை','ELEVATION':'உயரம்','Open 3D Earth':'3D பூமியைத் திற','Refresh':'புதுப்பி','Updated':'புதுப்பிக்கப்பட்டது',
      'What the forecast means':'முன்னறிவிப்பு என்ன சொல்கிறது','How the evidence connects':'ஆதாரங்கள் ஒன்றுடன் ஒன்று எவ்வாறு தொடர்புபடுகின்றன','The daily rainfall bars show which forecast days may receive more rain.':'தினசரி மழை பட்டைகள் எந்த நாட்களில் அதிக மழை இருக்கலாம் என்பதைக் காட்டுகின்றன.','Forecast-grid estimate, not a rain-gauge measurement.':'முன்னறிவிப்பு கட்டத்தின் மதிப்பீடு; மழைமானி அளவீடு அல்ல.','Temperature range':'வெப்பநிலை வரம்பு','DAILY RAINFALL':'தினசரி மழைப்பொழிவு','RAIN PROBABILITY':'மழைக்கான சாத்தியம்','MAXIMUM WIND':'அதிகபட்ச காற்று வேகம்','HOURLY TEMPERATURE & WIND':'மணிநேர வெப்பநிலை மற்றும் காற்று','TEMPERATURE RANGE':'வெப்பநிலை வரம்பு','DAILY PRECIPITATION':'தினசரி மழைப்பொழிவு','Hourly precipitation (mm)':'மணிநேர மழைப்பொழிவு (மி.மீ.)','Daily precipitation total (mm)':'தினசரி மழை மொத்தம் (மி.மீ.)','Daily rainfall (mm)':'தினசரி மழை (மி.மீ.)','Maximum precipitation probability (%)':'மழைக்கான அதிகபட்ச சாத்தியம் (%)','Temperature (°C)':'வெப்பநிலை (°C)','Wind speed (km/h)':'காற்றின் வேகம் (கி.மீ./மணி)','Minimum temperature (°C)':'குறைந்தபட்ச வெப்பநிலை (°C)','Maximum temperature (°C)':'அதிகபட்ச வெப்பநிலை (°C)',
      'LIVE CONDITIONS':'நேரடி நிலைகள்','7 days':'7 நாட்கள்','14 days':'14 நாட்கள்','Refresh forecast':'முன்னறிவிப்பைப் புதுப்பி','SELECTED LOCATION':'தேர்ந்தெடுத்த இடம்','DATA RETRIEVED':'தரவு பெறப்பட்ட நேரம்','FORECAST HORIZON':'முன்னறிவிப்பு காலம்','INTERPRETING THE OUTLOOK':'முன்னறிவிப்பைப் புரிந்துகொள்வது','Rain right now':'தற்போதைய மழை','Today total':'இன்றைய மொத்தம்','Next 72 hours':'அடுத்த 72 மணி நேரம்','Rain chance':'மழை சாத்தியம்','HOURLY PRECIPITATION':'மணிநேர மழைப்பொழிவு','DAILY PRECIPITATION':'தினசரி மழைப்பொழிவு',
      'Data Laboratory':'தரவு ஆய்வகம்','Upload datasets, explore environmental data and compare flood-model performance':'தரவுத் தொகுப்புகளைப் பதிவேற்றி சுற்றுச்சூழல் தரவை ஆராய்ந்து வெள்ள மாதிரிகளை ஒப்பிடுங்கள்','Archived raw station reports':'சென்னை வானிலை பதிவுகள் — எளிய விளக்கம்','Reported air temperature':'தினசரி சராசரி காற்று வெப்பநிலை','Reported wind speed':'தினசரி சராசரி காற்று வேகம்','Reported relative humidity':'தினசரி சராசரி சார்பு ஈரப்பதம்','PRELIMINARY · QC NOT PROVIDED':'ஆரம்பநிலை · தரச் சரிபார்ப்பு இல்லை','RAW ONLY · QC NOT SUPPLIED':'மூலப் பதிவுகள் மட்டும் · தரச் சரிபார்ப்பு இல்லை','DATASET WORKSPACE':'தரவுத் தொகுப்பு பணியிடம்','What is this data?':'இந்தத் தரவு என்ன?','What is it useful for?':'இது எதற்குப் பயன்படும்?','What area and period does it cover?':'எந்தப் பகுதியையும் காலத்தையும் உள்ளடக்குகிறது?','Which variables move together?':'எந்த மாறிகள் ஒன்றாக மாறுகின்றன?','Correlation is a pattern, not proof of cause.':'தொடர்பு என்பது ஒரு முறை; காரணத்திற்கான ஆதாரம் அல்ல.','Daily average air temperature (°C)':'தினசரி சராசரி காற்று வெப்பநிலை (°C)','Daily average wind speed (m/s)':'தினசரி சராசரி காற்று வேகம் (மீ/வினாடி)','Daily average relative humidity (%)':'தினசரி சராசரி சார்பு ஈரப்பதம் (%)','Source reports grouped by day':'மூலப் பதிவுகள் நாள்வாரியாக தொகுக்கப்பட்டுள்ளன','View technical source notes':'தொழில்நுட்ப மூலக் குறிப்புகளைப் பார்க்க',
      'VARIABLE RELATIONSHIPS':'மாறிகளுக்கிடையிலான தொடர்புகள்','Correlation (r)':'தொடர்பு (r)','Show original sample rows (first 8)':'முதல் 8 அசல் பதிவுகளைக் காட்டு','Chennai Airport: daily weather patterns':'சென்னை விமான நிலையம்: தினசரி வானிலை மாறுபாடுகள்','SEVEN-DAY RAINFALL':'ஏழு நாள் மழைப்பொழிவு','Rainfall by forecast day':'முன்னறிவிப்பு நாள்வாரியான மழை','PRELIMINARY · REVIEW QC':'ஆரம்பநிலை · தரச் சரிபார்ப்பைப் பாருங்கள்','English':'English','Tamil':'தமிழ்','Hindi':'हिन्दी','No valid source values are available for this chart. Missing data is not zero.':'இந்த விளக்கப்படத்திற்கு சரியான மூல மதிப்புகள் இல்லை. விடுபட்ட தரவு பூஜ்யம் அல்ல.'
    },
    hi: {
      'Sign in with Google':'Google से साइन इन करें','Sign out':'साइन आउट','FREE ACCESS':'मुफ़्त उपयोग','LIMITED ACCESS':'सीमित उपयोग','OWNER ACCESS':'मालिक का उपयोग','Student Plus · 5 advanced modules':'Student Plus · 5 उन्नत मॉड्यूल','Student Plus · Limited Preview':'Student Plus · सीमित पूर्वावलोकन','ANSWER DEPTH':'उत्तर का विवरण','Quick':'संक्षिप्त','Standard':'सामान्य','Deep analysis':'गहन विश्लेषण','AI depth assessment':'AI गहराई आकलन',
      'Owner access active · no daily Research AI or advanced-graph cap.':'मालिक का उपयोग सक्रिय है · Research AI और उन्नत ग्राफ़ पर दैनिक सीमा नहीं है।',
      'Limited access · 10 Research AI questions/day · 3 AI advanced graphs/day · resets at midnight IST.':'सीमित उपयोग · प्रतिदिन 10 Research AI प्रश्न · 3 AI उन्नत ग्राफ़ · IST आधी रात को रीसेट।',
      'Free access · 10 Research AI questions/day · 3 advanced graphs/day · resets at midnight IST.':'मुफ़्त उपयोग · प्रतिदिन 10 Research AI प्रश्न · 3 उन्नत ग्राफ़ · IST आधी रात को रीसेट।',
      'Signed in with Google · click to sign out':'Google से साइन इन हैं · साइन आउट करने के लिए क्लिक करें',
      'Sign in with Google to link daily Research AI usage to your account':'दैनिक Research AI उपयोग को अपने खाते से जोड़ने के लिए Google से साइन इन करें',
      'OPERATIONS':'संचालन','OBSERVATION':'अवलोकन','ANALYSIS':'विश्लेषण','RESEARCH':'अनुसंधान','ADVANCED MONITORING':'उन्नत निगरानी','HAZARD RESEARCH':'आपदा अनुसंधान','SPATIAL RESEARCH':'स्थानिक अनुसंधान','MOBILITY & RESPONSE':'गतिशीलता और प्रतिक्रिया','SYSTEM':'प्रणाली',
      'Overview':'अवलोकन','Global Intelligence':'वैश्विक जानकारी','3D Earth':'3D पृथ्वी','Forecast':'पूर्वानुमान','Weather':'मौसम','Rainfall':'वर्षा','Flood Intelligence':'बाढ़ जानकारी','Ocean & Tsunami':'समुद्र और सुनामी','Thermal Satellite':'तापीय उपग्रह','Cyclone Tracking':'चक्रवात निगरानी','Climate Analytics':'जलवायु विश्लेषण','Disaster Monitoring':'आपदा निगरानी','Historical Explorer':'ऐतिहासिक खोज','Research AI':'अनुसंधान AI','Data Laboratory':'डेटा प्रयोगशाला','Reports':'रिपोर्ट','Research Projects':'शोध प्रोजेक्ट','College Workspace':'कॉलेज वर्कस्पेस','Event Intelligence':'घटना जानकारी','Weather Radar':'मौसम रडार','Ensemble Forecasting':'बहु-मॉडल पूर्वानुमान','Weather Station Network':'मौसम केंद्र नेटवर्क','Flood Inundation Mapping':'बाढ़ विस्तार मानचित्र','Waterlogging & Stagnant Water':'जलभराव और जमा पानी','Landslide Susceptibility Screening':'भूस्खलन संवेदनशीलता जाँच','River Intelligence':'नदी जानकारी','Multi-Hazard Interaction':'बहु-आपदा संबंध','Forecast Validation Centre':'पूर्वानुमान सत्यापन केंद्र','Infrastructure Intelligence':'बुनियादी ढाँचा जानकारी','Environmental Digital Twin':'पर्यावरण डिजिटल ट्विन','What-If Scenario Lab':'क्या हो अगर? प्रयोगशाला','Interactive Timeline':'इंटरैक्टिव समयरेखा','Scientific Reports':'वैज्ञानिक रिपोर्ट','Traffic Impact':'यातायात प्रभाव','Notification':'सूचनाएँ','API Management':'API प्रबंधन','Settings':'सेटिंग्स','Show Student Plus':'Student Plus टूल दिखाएँ','Hide Student Plus':'Student Plus टूल छिपाएँ','Collapse':'समेटें','MADE BY QUANTUM MINDS':'क्वांटम माइंड्स द्वारा निर्मित',
      'Ask Research AI':'Research AI से पूछें','Search location…':'स्थान खोजें…','Choose language':'भाषा चुनें','LANGUAGE':'भाषा','Weather overview':'मौसम का अवलोकन','Atmospheric conditions and the seven-day outlook for your selected location.':'चुने गए स्थान की वायुमंडलीय स्थिति और अगले सात दिनों का पूर्वानुमान।',
      'CURRENT CONDITIONS':'वर्तमान स्थिति','Current conditions':'वर्तमान स्थिति','WIND STATUS':'हवा की स्थिति','DAYLIGHT WINDOW':'दिन का प्रकाश समय','LOCAL TIME':'स्थानीय समय','SUNRISE':'सूर्योदय','SUNSET':'सूर्यास्त','Feels like':'महसूस होने वाला तापमान','Relative humidity':'सापेक्ष आर्द्रता','Selected location':'चुना गया स्थान','PRECIPITATION':'वर्षण','HUMIDITY':'आर्द्रता','WIND':'हवा','TODAY\'S HIGH / LOW':'आज का अधिकतम / न्यूनतम','Cross-module research':'मॉड्यूलों का संयुक्त अनुसंधान','Ask in everyday English. Research AI can bring together relevant weather, flood, river, infrastructure, cyclone, air-quality and historical evidence when those sources are available, and explain what is missing.':'Research AI उपलब्ध मौसम, बाढ़, नदी, बुनियादी ढाँचे, चक्रवात, वायु गुणवत्ता और ऐतिहासिक साक्ष्यों को जोड़कर समझा सकता है और अनुपलब्ध जानकारी भी बताएगा।',
      'Start a research conversation':'अनुसंधान बातचीत शुरू करें','Analyse uploaded data':'अपलोड किए गए डेटा का विश्लेषण करें','OFFICIAL WARNING FEED':'आधिकारिक चेतावनी फ़ीड','Area-matched alerts':'स्थान से मेल खाने वाली चेतावनियाँ','Checking official alert records…':'आधिकारिक चेतावनी रिकॉर्ड जाँचे जा रहे हैं…','HYDROLOGICAL CONTEXT':'जलवैज्ञानिक संदर्भ','Nearest river station':'निकटतम नदी मापन केंद्र','Searching nearby river stations…':'पास के नदी केंद्र खोजे जा रहे हैं…','SHORT-RANGE PRECIPITATION':'अल्पकालिक वर्षा','Rain next 24 hours':'अगले 24 घंटों की वर्षा','Checking hourly forecast…':'प्रति घंटा पूर्वानुमान जाँचा जा रहा है…','A total is shown only when all 24 hourly values are present.':'कुल राशि तभी दिखाई जाती है जब सभी 24 प्रति-घंटे मान उपलब्ध हों।',
      'WORKSPACE NAVIGATION':'कार्यस्थान नेविगेशन','Explore detail pages':'विस्तृत पृष्ठ देखें','QUICK LINKS':'त्वरित लिंक','Flood & River':'बाढ़ और नदी','FORECAST OUTLOOK':'पूर्वानुमान दृष्टि','Next seven days':'अगले सात दिन','Full forecast':'पूरा पूर्वानुमान','INTRADAY TREND':'दिन के भीतर बदलाव','Temperature movement':'तापमान में बदलाव','LATITUDE':'अक्षांश','LONGITUDE':'देशांतर','ELEVATION':'ऊँचाई','Open 3D Earth':'3D पृथ्वी खोलें','Refresh':'रीफ़्रेश करें','Updated':'अपडेट किया गया',
      'What the forecast means':'पूर्वानुमान का अर्थ','How the evidence connects':'साक्ष्य आपस में कैसे जुड़ते हैं','The daily rainfall bars show which forecast days may receive more rain.':'दैनिक वर्षा के बार दिखाते हैं कि किन पूर्वानुमान दिनों में अधिक बारिश हो सकती है।','Forecast-grid estimate, not a rain-gauge measurement.':'यह पूर्वानुमान ग्रिड का अनुमान है, वर्षामापी का माप नहीं।','Temperature range':'तापमान सीमा','DAILY RAINFALL':'दैनिक वर्षा','RAIN PROBABILITY':'वर्षा की संभावना','MAXIMUM WIND':'अधिकतम हवा की गति','HOURLY TEMPERATURE & WIND':'प्रति घंटा तापमान और हवा','TEMPERATURE RANGE':'तापमान सीमा','DAILY PRECIPITATION':'दैनिक वर्षण','Hourly precipitation (mm)':'प्रति घंटा वर्षा (मिमी)','Daily precipitation total (mm)':'दैनिक कुल वर्षा (मिमी)','Daily rainfall (mm)':'दैनिक वर्षा (मिमी)','Maximum precipitation probability (%)':'अधिकतम वर्षा संभावना (%)','Temperature (°C)':'तापमान (°C)','Wind speed (km/h)':'हवा की गति (किमी/घंटा)','Minimum temperature (°C)':'न्यूनतम तापमान (°C)','Maximum temperature (°C)':'अधिकतम तापमान (°C)',
      'LIVE CONDITIONS':'वर्तमान स्थितियाँ','7 days':'7 दिन','14 days':'14 दिन','Refresh forecast':'पूर्वानुमान रीफ़्रेश करें','SELECTED LOCATION':'चुना गया स्थान','DATA RETRIEVED':'डेटा प्राप्त समय','FORECAST HORIZON':'पूर्वानुमान अवधि','INTERPRETING THE OUTLOOK':'पूर्वानुमान को समझना','Rain right now':'अभी की वर्षा','Today total':'आज का कुल','Next 72 hours':'अगले 72 घंटे','Rain chance':'वर्षा की संभावना','HOURLY PRECIPITATION':'प्रति घंटा वर्षा','DAILY PRECIPITATION':'दैनिक वर्षा',
      'Data Laboratory':'डेटा प्रयोगशाला','Upload datasets, explore environmental data and compare flood-model performance':'डेटासेट अपलोड करें, पर्यावरणीय डेटा देखें और बाढ़ मॉडल के प्रदर्शन की तुलना करें','Archived raw station reports':'चेन्नई मौसम रिकॉर्ड — सरल व्याख्या','Reported air temperature':'दैनिक औसत वायु तापमान','Reported wind speed':'दैनिक औसत हवा की गति','Reported relative humidity':'दैनिक औसत सापेक्ष आर्द्रता','PRELIMINARY · QC NOT PROVIDED':'प्रारंभिक · गुणवत्ता जाँच उपलब्ध नहीं','RAW ONLY · QC NOT SUPPLIED':'केवल मूल रिकॉर्ड · गुणवत्ता जाँच उपलब्ध नहीं','DATASET WORKSPACE':'डेटासेट कार्यस्थान','What is this data?':'यह डेटा क्या है?','What is it useful for?':'यह किस काम आता है?','What area and period does it cover?':'यह किस क्षेत्र और अवधि को कवर करता है?','Which variables move together?':'कौन-से चर साथ में बदलते हैं?','Correlation is a pattern, not proof of cause.':'सहसंबंध एक पैटर्न है, कारण का प्रमाण नहीं।','Daily average air temperature (°C)':'दैनिक औसत वायु तापमान (°C)','Daily average wind speed (m/s)':'दैनिक औसत हवा की गति (मी/से)','Daily average relative humidity (%)':'दैनिक औसत सापेक्ष आर्द्रता (%)','Source reports grouped by day':'स्रोत रिकॉर्ड दिन के अनुसार समूहित','View technical source notes':'तकनीकी स्रोत नोट देखें',
      'VARIABLE RELATIONSHIPS':'चर संबंध','Correlation (r)':'सहसंबंध (r)','Show original sample rows (first 8)':'मूल नमूना रिकॉर्ड दिखाएँ (पहले 8)','Chennai Airport: daily weather patterns':'चेन्नई हवाई अड्डा: दैनिक मौसम के पैटर्न','SEVEN-DAY RAINFALL':'सात-दिन की वर्षा','Rainfall by forecast day':'पूर्वानुमान के दिन के अनुसार वर्षा','PRELIMINARY · REVIEW QC':'प्रारंभिक · गुणवत्ता जाँच देखें','English':'English','Tamil':'தமிழ்','Hindi':'हिन्दी','No valid source values are available for this chart. Missing data is not zero.':'इस चार्ट के लिए मान्य स्रोत मान उपलब्ध नहीं हैं। अनुपलब्ध डेटा शून्य नहीं होता।'
    }

  };

  // Broader product vocabulary keeps page workspaces, live status messages,
  // explanations and chart captions consistent in the selected language.
  Object.assign(I18N.ta, {
    'Language updated.':'மொழி மாற்றப்பட்டது.',
    'Loading':'ஏற்றப்படுகிறது','Loading…':'ஏற்றப்படுகிறது…','Please wait…':'காத்திருக்கவும்…',
    'Not available':'கிடைக்கவில்லை','Unavailable':'கிடைக்கவில்லை','Unknown':'தெரியவில்லை',
    'Data unavailable':'தரவு கிடைக்கவில்லை','No data available':'தரவு கிடைக்கவில்லை',
    'No records found':'பதிவுகள் எதுவும் இல்லை','No matching records':'பொருந்தும் பதிவுகள் இல்லை',
    'Not yet checked':'இன்னும் சரிபார்க்கப்படவில்லை','Not verified':'சரிபார்க்கப்படவில்லை',
    'Not evaluated':'மதிப்பீடு செய்யப்படவில்லை','Not loaded':'ஏற்றப்படவில்லை',
    'Not configured':'அமைக்கப்படவில்லை','Unable to load':'ஏற்ற முடியவில்லை',
    'Last updated':'கடைசியாகப் புதுப்பிக்கப்பட்டது','Last checked':'கடைசியாகச் சரிபார்க்கப்பட்டது',
    'Last retrieved':'கடைசியாகப் பெறப்பட்டது','Updated at':'புதுப்பிக்கப்பட்ட நேரம்',
    'Retrieved at':'பெறப்பட்ட நேரம்','Checked at':'சரிபார்க்கப்பட்ட நேரம்',
    'Data source':'தரவு மூலம்','Source data':'மூலத் தரவு','Source':'மூலம்',
    'Data quality':'தரவு தரம்','Quality check':'தரச் சரிபார்ப்பு','Quality':'தரம்',
    'Data coverage':'தரவு பரவல்','Coverage':'கிடைக்கும் தரவு பரப்பு',
    'Provenance':'தரவு மூல விவரம்','Freshness':'தரவு புதுப்பிப்பு நிலை',
    'Limitations':'வரம்புகள்','Important limitations':'முக்கிய வரம்புகள்',
    'Status':'நிலை','Current status':'தற்போதைய நிலை','Error':'பிழை',
    'Warning':'எச்சரிக்கை','Success':'வெற்றி','Pending':'நிலுவையில்',
    'Active':'செயலில்','Inactive':'செயலற்ற','Expired':'காலாவதியானது',
    'Retry':'மீண்டும் முயற்சி','Try again':'மீண்டும் முயற்சிக்கவும்',
    'Show details':'விவரங்களைக் காட்டு','Hide details':'விவரங்களை மறை',
    'View all':'அனைத்தையும் பார்','Download':'பதிவிறக்கு','Export':'ஏற்றுமதி செய்',
    'Select':'தேர்ந்தெடு','Search':'தேடு','Search location':'இடத்தைத் தேடு',
    'Current':'தற்போதைய','Historical':'வரலாற்று','Observed':'அளவிடப்பட்ட',
    'Estimated':'மதிப்பிடப்பட்ட','Modelled':'மாதிரி கணிக்கப்பட்ட',
    'Forecast model':'முன்னறிவிப்பு மாதிரி','Forecast data':'முன்னறிவிப்புத் தரவு',
    'Observation data':'அளவீட்டுத் தரவு','Reference data':'ஒப்பீட்டுத் தரவு',
    'Rain':'மழை','Temperature':'வெப்பநிலை','Wind':'காற்று','Humidity':'ஈரப்பதம்',
    'Pressure':'அழுத்தம்','Cloud':'மேகம்','Precipitation':'மழைப்பொழிவு',
    'Probability':'சாத்தியம்','Risk':'ஆபத்து','Risk level':'ஆபத்து நிலை',
    'Low':'குறைவு','Moderate':'மிதமான','High':'அதிகம்','Severe':'கடுமையான',
    'Extreme':'மிகக் கடுமையான','Flood':'வெள்ளம்','Cyclone':'புயல்',
    'Earthquake':'நிலநடுக்கம்','Landslide':'நிலச்சரிவு','River':'நதி',
    'Ocean':'கடல்','Satellite':'செயற்கைக்கோள்','Station':'நிலையம்',
    'Observation':'கண்காணிப்பு','Analysis':'பகுப்பாய்வு','Explanation':'விளக்கம்',
    'Interpretation':'பொருள் விளக்கம்','Key findings':'முக்கிய கண்டுபிடிப்புகள்',
    'What this means':'இதன் பொருள்','Why it matters':'இது ஏன் முக்கியம்',
    'How to read this chart':'இந்த விளக்கப்படத்தை எப்படிப் படிப்பது',
    'Graph':'வரைபடம்','Chart':'விளக்கப்படம்','Daily':'தினசரி','Hourly':'மணிநேர',
    'Weekly':'வாராந்திர','Monthly':'மாதாந்திர','Annual':'ஆண்டு',
    'Total':'மொத்தம்','Average':'சராசரி','Maximum':'அதிகபட்சம்',
    'Minimum':'குறைந்தபட்சம்','Recorded':'பதிவான','Records':'பதிவுகள்',
    'Value':'மதிப்பு','Count':'எண்ணிக்கை','Unit':'அலகு','Location':'இடம்',
    'Latitude':'அட்சரேகை','Longitude':'தீர்க்கரேகை','Elevation':'உயரம்',
    'Nearby':'அருகிலுள்ள','Details':'விவரங்கள்','Available':'கிடைக்கிறது',
    'Data':'தரவு','Environment':'சுற்றுச்சூழல்','Climate':'காலநிலை',
    'Research':'ஆராய்ச்சி','Comparison':'ஒப்பீடு',
    'No forecast data was returned.':'முன்னறிவிப்புத் தரவு எதுவும் கிடைக்கவில்லை.',
    'No valid source values are available for this chart. Missing data is not zero.':'இந்த விளக்கப்படத்திற்கு சரியான மூல மதிப்புகள் இல்லை. விடுபட்ட தரவு பூஜ்யம் அல்ல.',
    'Forecast precipitation (mm/day)':'முன்னறிவிக்கப்பட்ட மழைப்பொழிவு (மி.மீ./நாள்)',
    'Observed river water level (m)':'அளவிடப்பட்ட நதி நீர்மட்டம் (மீட்டர்)',
    'Global temperature anomaly (°C)':'உலகளாவிய வெப்பநிலை விலகல் (°C)',
    'Monthly relative sea level (mm RLR)':'மாதாந்திர ஒப்பீட்டு கடல் மட்டம் (மி.மீ. RLR)',
    'Daily precipitation (mm)':'தினசரி மழைப்பொழிவு (மி.மீ.)',
    'Hourly precipitation (mm)':'மணிநேர மழைப்பொழிவு (மி.மீ.)',
    'No values are inferred.':'மதிப்புகள் எதுவும் ஊகித்துச் சேர்க்கப்படவில்லை.',
    'Missing data is not zero.':'விடுபட்ட தரவு பூஜ்யம் அல்ல.',
    'Source and date range are shown in the chart data.':'விளக்கப்படத் தரவில் மூலமும் தேதிக் காலவரம்பும் காட்டப்பட்டுள்ளன.',
    'Research graph':'ஆராய்ச்சி விளக்கப்படம்','Number of records':'பதிவுகளின் எண்ணிக்கை',
    'Records by date':'தேதிவாரியான பதிவுகள்','Data summary':'தரவு சுருக்கம்',
    'Plain-language explanation':'எளிய மொழி விளக்கம்','What the data shows':'தரவு காட்டுவது என்ன?',
    'What the data cannot tell us':'இந்தத் தரவு எதை உறுதிப்படுத்த முடியாது?',
    'Forecast, not an observation':'இது முன்னறிவிப்பு; நேரடி அளவீடு அல்ல',
    'Model estimate, not a ground measurement':'இது மாதிரி மதிப்பீடு; தரை அளவீடு அல்ல',
    'Official warning':'அதிகாரப்பூர்வ எச்சரிக்கை',
    'Preliminary screening':'ஆரம்பநிலை இடர் சோதனை',
    'Not a validated prediction':'அறிவியல் ரீதியாகச் சரிபார்க்கப்பட்ட முன்னறிவிப்பு அல்ல',
    'No official warning records are currently stored.':'தற்போது அதிகாரப்பூர்வ எச்சரிக்கை பதிவுகள் சேமிக்கப்படவில்லை.',
    'This is not evidence that no warning exists.':'இதனால் எச்சரிக்கை எதுவும் இல்லை என்று உறுதிப்படுத்த முடியாது.',
    'Check the issuing authority directly.':'எச்சரிக்கை வெளியிட்ட அதிகாரப்பூர்வ அமைப்பை நேரடியாகச் சரிபார்க்கவும்.'
  });

  Object.assign(I18N.hi, {
    'Language updated.':'भाषा बदल दी गई है।',
    'Loading':'लोड हो रहा है','Loading…':'लोड हो रहा है…','Please wait…':'कृपया प्रतीक्षा करें…',
    'Not available':'उपलब्ध नहीं','Unavailable':'उपलब्ध नहीं','Unknown':'अज्ञात',
    'Data unavailable':'डेटा उपलब्ध नहीं','No data available':'कोई डेटा उपलब्ध नहीं',
    'No records found':'कोई रिकॉर्ड नहीं मिला','No matching records':'कोई मेल खाता रिकॉर्ड नहीं',
    'Not yet checked':'अभी जाँचा नहीं गया','Not verified':'सत्यापित नहीं',
    'Not evaluated':'मूल्यांकन नहीं हुआ','Not loaded':'लोड नहीं हुआ',
    'Not configured':'कॉन्फ़िगर नहीं है','Unable to load':'लोड नहीं किया जा सका',
    'Last updated':'अंतिम बार अपडेट','Last checked':'अंतिम बार जाँचा गया',
    'Last retrieved':'अंतिम बार प्राप्त','Updated at':'अपडेट का समय',
    'Retrieved at':'प्राप्ति का समय','Checked at':'जाँच का समय',
    'Data source':'डेटा स्रोत','Source data':'स्रोत डेटा','Source':'स्रोत',
    'Data quality':'डेटा गुणवत्ता','Quality check':'गुणवत्ता जाँच','Quality':'गुणवत्ता',
    'Data coverage':'डेटा कवरेज','Coverage':'कवरेज',
    'Provenance':'डेटा का स्रोत विवरण','Freshness':'डेटा की नवीनता',
    'Limitations':'सीमाएँ','Important limitations':'महत्वपूर्ण सीमाएँ',
    'Status':'स्थिति','Current status':'वर्तमान स्थिति','Error':'त्रुटि',
    'Warning':'चेतावनी','Success':'सफलता','Pending':'लंबित',
    'Active':'सक्रिय','Inactive':'निष्क्रिय','Expired':'समाप्त',
    'Retry':'फिर से प्रयास करें','Try again':'दोबारा कोशिश करें',
    'Show details':'विवरण दिखाएँ','Hide details':'विवरण छिपाएँ',
    'View all':'सभी देखें','Download':'डाउनलोड','Export':'निर्यात करें',
    'Select':'चुनें','Search':'खोजें','Search location':'स्थान खोजें',
    'Current':'वर्तमान','Historical':'ऐतिहासिक','Observed':'अवलोकित',
    'Estimated':'अनुमानित','Modelled':'मॉडल आधारित',
    'Forecast model':'पूर्वानुमान मॉडल','Forecast data':'पूर्वानुमान डेटा',
    'Observation data':'अवलोकन डेटा','Reference data':'संदर्भ डेटा',
    'Rain':'बारिश','Temperature':'तापमान','Wind':'हवा','Humidity':'आर्द्रता',
    'Pressure':'दबाव','Cloud':'बादल','Precipitation':'वर्षा',
    'Probability':'संभावना','Risk':'जोखिम','Risk level':'जोखिम स्तर',
    'Low':'कम','Moderate':'मध्यम','High':'अधिक','Severe':'गंभीर',
    'Extreme':'अत्यधिक','Flood':'बाढ़','Cyclone':'चक्रवात',
    'Earthquake':'भूकंप','Landslide':'भूस्खलन','River':'नदी',
    'Ocean':'समुद्र','Satellite':'उपग्रह','Station':'केंद्र',
    'Observation':'अवलोकन','Analysis':'विश्लेषण','Explanation':'व्याख्या',
    'Interpretation':'अर्थ समझना','Key findings':'मुख्य निष्कर्ष',
    'What this means':'इसका अर्थ','Why it matters':'यह क्यों महत्वपूर्ण है',
    'How to read this chart':'इस चार्ट को कैसे पढ़ें',
    'Graph':'ग्राफ़','Chart':'चार्ट','Daily':'दैनिक','Hourly':'प्रति घंटा',
    'Weekly':'साप्ताहिक','Monthly':'मासिक','Annual':'वार्षिक',
    'Total':'कुल','Average':'औसत','Maximum':'अधिकतम',
    'Minimum':'न्यूनतम','Recorded':'दर्ज','Records':'रिकॉर्ड',
    'Value':'मान','Count':'संख्या','Unit':'इकाई','Location':'स्थान',
    'Latitude':'अक्षांश','Longitude':'देशांतर','Elevation':'ऊँचाई',
    'Nearby':'पास में','Details':'विवरण','Available':'उपलब्ध',
    'Data':'डेटा','Environment':'पर्यावरण','Climate':'जलवायु',
    'Research':'अनुसंधान','Comparison':'तुलना',
    'No forecast data was returned.':'पूर्वानुमान डेटा प्राप्त नहीं हुआ।',
    'No valid source values are available for this chart. Missing data is not zero.':'इस चार्ट के लिए मान्य स्रोत मान उपलब्ध नहीं हैं। अनुपलब्ध डेटा शून्य नहीं होता।',
    'Forecast precipitation (mm/day)':'पूर्वानुमानित वर्षा (मिमी/दिन)',
    'Observed river water level (m)':'मापा गया नदी जलस्तर (मीटर)',
    'Global temperature anomaly (°C)':'वैश्विक तापमान विचलन (°C)',
    'Monthly relative sea level (mm RLR)':'मासिक सापेक्ष समुद्र स्तर (मिमी RLR)',
    'Daily precipitation (mm)':'दैनिक वर्षा (मिमी)',
    'Hourly precipitation (mm)':'प्रति घंटा वर्षा (मिमी)',
    'No values are inferred.':'कोई मान अनुमान से नहीं जोड़ा गया है।',
    'Missing data is not zero.':'अनुपलब्ध डेटा शून्य नहीं होता।',
    'Source and date range are shown in the chart data.':'चार्ट डेटा में स्रोत और तारीख की अवधि दिखाई गई है।',
    'Research graph':'अनुसंधान ग्राफ़','Number of records':'रिकॉर्ड की संख्या',
    'Records by date':'तारीख के अनुसार रिकॉर्ड','Data summary':'डेटा सारांश',
    'Plain-language explanation':'सरल भाषा में व्याख्या','What the data shows':'डेटा क्या दिखाता है?',
    'What the data cannot tell us':'यह डेटा क्या साबित नहीं कर सकता?',
    'Forecast, not an observation':'यह पूर्वानुमान है, प्रत्यक्ष अवलोकन नहीं',
    'Model estimate, not a ground measurement':'यह मॉडल का अनुमान है, ज़मीनी माप नहीं',
    'Official warning':'आधिकारिक चेतावनी',
    'Preliminary screening':'प्रारंभिक जोखिम जाँच',
    'Not a validated prediction':'यह सत्यापित पूर्वानुमान नहीं है',
    'No official warning records are currently stored.':'अभी कोई आधिकारिक चेतावनी रिकॉर्ड संग्रहीत नहीं है।',
    'This is not evidence that no warning exists.':'इससे यह साबित नहीं होता कि कोई चेतावनी नहीं है।',
    'Check the issuing authority directly.':'जारी करने वाली आधिकारिक एजेंसी से सीधे जाँच करें।'
  });


  // Full-page explanatory copy for the main monitoring and validation workspaces.
  Object.assign(I18N.ta, {
    'Science readiness could not be loaded because Supabase is not connected.':'Supabase இணைக்கப்படாததால் அறிவியல் தரத் தயார்நிலையை ஏற்ற முடியவில்லை.',
    'Loading station, archive, flood-inventory and model-evaluation counts…':'நிலையம், காப்பகம், வெள்ளப் பதிவுகள் மற்றும் மாதிரி மதிப்பீட்டு எண்ணிக்கைகள் ஏற்றப்படுகின்றன…',
    'No publishable weather-verification metrics yet.':'வானிலை முன்னறிவிப்பு சரிபார்ப்புக்கான வெளியிடத்தக்க அளவீடுகள் இன்னும் இல்லை.',
    'No accepted matched samples':'ஏற்றுக்கொள்ளப்பட்ட பொருந்திய மாதிரிகள் இல்லை',
    'REFERENCE SOURCE':'ஒப்பீட்டு மூலம்','LEAD-TIME BREAKDOWN':'முன்னறிவிப்பு முன்காலப் பிரிப்பு',
    'QUALITY NOTE':'தரக் குறிப்பு','Sample-size caution':'மாதிரி எண்ணிக்கை குறித்த எச்சரிக்கை',
    'FLOOD INVENTORY EVENTS':'வெள்ள நிகழ்வு பதிவுகள்','DATE-PARSED EVENTS':'தேதி கண்டறியப்பட்ட நிகழ்வுகள்',
    'VERIFIED COORDINATE EVENTS':'சரிபார்க்கப்பட்ட ஆயத்தொலைவு நிகழ்வுகள்',
    'MODEL COMPARISON RUNS':'மாதிரி ஒப்பீட்டு இயக்கங்கள்',
    'EVENT-LEVEL SCORE ROWS':'நிகழ்வு-நிலை மதிப்பீட்டு பதிவுகள்',
    'Why flood scores are unavailable':'வெள்ள மதிப்பீட்டு மதிப்புகள் ஏன் இல்லை?',
    'HOW TO READ THESE RESULTS':'இந்த முடிவுகளை எப்படிப் புரிந்துகொள்வது',
    'Mean absolute error in the measurement unit. Lower is better for the matched sample.':'அளவீட்டு அலகில் கணக்கிடப்பட்ட சராசரி முழுப் பிழை. பொருந்திய மாதிரியில் குறைவான மதிப்பு சிறந்தது.',
    'Not calculated. These require independent event labels and an agreed spatial/temporal matching rule.':'இவை கணக்கிடப்படவில்லை. இதற்கு தனித்துவமான நிகழ்வு அடையாளங்களும் ஒப்புக்கொள்ளப்பட்ட இடம்/காலப் பொருத்த விதியும் தேவை.',
    'No validation metrics are displayed because the evidence service did not respond.':'ஆதாரச் சேவை பதிலளிக்காததால் சரிபார்ப்பு அளவீடுகள் காட்டப்படவில்லை.',
    '3D globe library did not load · check your internet connection':'3D பூகோள நூலகம் ஏற்றப்படவில்லை · இணைய இணைப்பைச் சரிபார்க்கவும்',
    'NEARBY DRAIN':'அருகிலுள்ள வடிகால்','DISTANCE':'தூரம்','RECORDED STATUS':'பதிவுசெய்யப்பட்ட நிலை',
    'FLOW ATTRIBUTE':'நீரோட்டப் பண்பு','Drainage inventory query unavailable for this point.':'இந்த இடத்திற்கான வடிகால் தரவுத்தொகுப்பு வினா கிடைக்கவில்லை.',
    'DISTRICT FLOODED AREA':'மாவட்ட வெள்ளப் பரப்பு','Corrected district aggregate · not point-level':'திருத்தப்பட்ட மாவட்ட மொத்தம் · குறிப்பிட்ட புள்ளிக்கான அளவீடு அல்ல',
    'PERMANENT WATER':'நிரந்தர நீர்ப்பரப்பு','MEAN FLOOD DURATION':'சராசரி வெள்ளக் காலம்',
    'District aggregate in imported source':'இறக்குமதி செய்யப்பட்ட மூலத்தின் மாவட்ட மொத்தம்',
    'Gridded terrain context':'கட்டமைக்கப்பட்ட உயரத் தரவு சூழல்',
    'HISTORICAL FLOOD EVIDENCE':'வரலாற்று வெள்ள ஆதாரம்','CYCLONE TRACK PROXIMITY':'புயல் பாதை அருகாமை',
    'STORM / SEASON':'புயல் / பருவம்','CLOSEST':'அருகிலுள்ளது','MAX WIND':'அதிகபட்ச காற்று',
    'BASIN':'கடல் வடிநிலம்',
    'No stored track point was found within 100 km in the returned archive window, or the query was unavailable.':'திரும்பப் பெறப்பட்ட காப்பகக் காலத்தில் 100 கி.மீ. சுற்றளவில் சேமிக்கப்பட்ட பாதைப் புள்ளி கிடைக்கவில்லை; அல்லது தரவு வினா கிடைக்கவில்லை.',
    'RIVER WATER-LEVEL OBSERVATIONS':'நதி நீர்மட்ட அளவீடுகள்','STATION / RIVER':'நிலையம் / நதி',
    'LEVEL':'நீர்மட்டம்','FRESHNESS / TIME':'தரவு புதுப்பிப்பு / நேரம்',
    'No station record was returned within 100 km. This does not mean there are no rivers or flood risks nearby.':'100 கி.மீ. சுற்றளவில் நிலையப் பதிவு கிடைக்கவில்லை. இதனால் அருகில் நதிகளோ வெள்ள அபாயமோ இல்லை என்று அர்த்தமல்ல.',
    'STORM-WATER DRAINAGE INVENTORY · 1 KM':'மழைநீர் வடிகால் பதிவுகள் · 1 கி.மீ.',
    'Waterlogging / stagnant-water assessment: NOT YET MODELLED.':'நீர்த்தேக்கம் / தேங்கிய நீர் மதிப்பீடு: இன்னும் மாதிரியாக்கப்படவில்லை.',
    'GLOBAL EVENT CONTEXT · SELECT A LOCATION FOR LOCAL FORECAST':'உலக நிகழ்வு சூழல் · உள்ளூர் முன்னறிவிப்புக்கு ஓர் இடத்தைத் தேர்ந்தெடுக்கவும்',
    'Multi-hazard records':'பல பேரிடர் பதிவுகள்','Cyclone records':'புயல் பதிவுகள்',
    'Last event refresh':'நிகழ்வுத் தரவு கடைசியாகப் புதுப்பிக்கப்பட்டது','Feed mode':'தரவு ஊட்ட முறை',
    'Current temperature':'தற்போதைய வெப்பநிலை','Today rainfall forecast':'இன்றைய மழை முன்னறிவிப்பு',
    'The weather row is a modelled grid estimate for one selected coordinate. It is not a worldwide average or a station observation.':'இந்த வானிலை வரி ஒரு குறிப்பிட்ட ஆயத்தொலைவுக்கான மாதிரி கட்ட மதிப்பீடு. இது உலகளாவிய சராசரியோ நிலைய அளவீடோ அல்ல.',
    'No matching alert in the current cache. This does not mean local conditions are risk-free.':'தற்போதைய சேமிப்பகத்தில் பொருந்தும் எச்சரிக்கை இல்லை. இதனால் அந்த இடத்தில் அபாயம் இல்லை என்று அர்த்தமல்ல.',
    'Seven-day forecast is not available yet.':'ஏழு நாள் முன்னறிவிப்பு இன்னும் கிடைக்கவில்லை.',
    'A bar chart makes it easier to compare which forecast days may receive more rain.':'எந்த முன்னறிவிப்பு நாட்களில் அதிக மழை கிடைக்கலாம் என்பதை பட்டை விளக்கப்படம் எளிதாக ஒப்பிட உதவுகிறது.',
    'The current forecast row is a model estimate for the selected location.':'தற்போதைய முன்னறிவிப்பு வரி தேர்ந்தெடுத்த இடத்திற்கான மாதிரி மதிப்பீடு.',
    'OPTIONAL CURRENT CONDITIONS':'விருப்பத் தற்போதைய நிலைகள்','REFERENCE ONLY':'ஒப்பீட்டுக்காக மட்டும்',
    'Not tested. Configure WEATHERAPI_KEY in Supabase Edge Function secrets to enable this source.':'சோதிக்கப்படவில்லை. இந்த மூலத்தை இயக்க Supabase Edge Function ரகசியங்களில் WEATHERAPI_KEY அமைக்கவும்.',
    'Not tested. Configure OPENWEATHER_API_KEY in Supabase Edge Function secrets to enable this source.':'சோதிக்கப்படவில்லை. இந்த மூலத்தை இயக்க Supabase Edge Function ரகசியங்களில் OPENWEATHER_API_KEY அமைக்கவும்.',
    'FORECAST EVIDENCE ARCHIVE':'முன்னறிவிப்பு ஆதாரக் காப்பகம்',
    'A separate server-side record of hourly forecast vintages for later evaluation.':'பின்னர் மதிப்பீடு செய்வதற்காக மணிநேர முன்னறிவிப்பு பதிப்புகள் சேவையகத்தில் தனியாகப் பதிவு செய்யப்படுகின்றன.',
    'PRELIMINARY FLOOD SCREENING INDEX':'ஆரம்பநிலை வெள்ள இடர் சோதனை குறியீடு',
    'Rainfall-trigger screening only · selected coordinate · 0–100 heuristic scale':'மழையைத் தூண்டுதலாகக் கொண்ட ஆரம்ப சோதனை மட்டும் · தேர்ந்தெடுத்த ஆயத்தொலைவு · 0–100 கணிப்பு அளவுகோல்',
    '24-hour rainfall component · 75% weight':'24 மணி நேர மழைக் கூறு · 75% பங்கு',
    'Hourly rainfall-burst component · 25% weight':'மணிநேர மழைத் தீவிரக் கூறு · 25% பங்கு',
    'PRELIMINARY FLOOD SCREENING':'ஆரம்பநிலை வெள்ள இடர் சோதனை',
    'Flood screening is not a validated flood prediction.':'வெள்ள இடர் சோதனை என்பது சரிபார்க்கப்பட்ட வெள்ள முன்னறிவிப்பு அல்ல.',
    'SUPABASE RIVER OBSERVATIONS':'SUPABASE நதி அளவீடுகள்',
    'Stored Tamil Nadu station records · source agency labels retained':'சேமிக்கப்பட்ட தமிழ்நாடு நிலையப் பதிவுகள் · மூல நிறுவனப் பெயர்கள் அப்படியே வைக்கப்பட்டுள்ளன',
    'OFFICIAL FLOOD & DISASTER WARNINGS':'அதிகாரப்பூர்வ வெள்ளம் மற்றும் பேரிடர் எச்சரிக்கைகள்',
    'No river station records are stored yet.':'நதி நிலையப் பதிவுகள் இன்னும் சேமிக்கப்படவில்லை.',
    'ORIGINAL ISSUER MESSAGE · VERBATIM':'வெளியிட்டவரின் அசல் செய்தி · மாற்றமின்றி',
    'SAVED OFFICIAL WARNING RECORDS COULD NOT BE LOADED':'சேமிக்கப்பட்ட அதிகாரப்பூர்வ எச்சரிக்கைப் பதிவுகளை ஏற்ற முடியவில்லை',
    'Live official bulletins and global event records, with cached last-known data when offline.':'நேரடி அதிகாரப்பூர்வ அறிவிப்புகளும் உலக நிகழ்வுப் பதிவுகளும்; இணையம் இல்லாதபோது கடைசியாகப் பெற்ற தரவு காட்டப்படும்.',
    'GLOBAL TRACKING MAP':'உலகளாவிய கண்காணிப்பு வரைபடம்',
    'FEED CONNECTIVITY':'தரவு ஊட்ட இணைப்பு நிலை','Refresh to test the feeds.':'தரவு ஊட்டங்களைச் சோதிக்கப் புதுப்பிக்கவும்.',
    'HISTORICAL BEST-TRACK ARCHIVE':'வரலாற்று சிறந்த பாதைக் காப்பகம்',
    'CYCLONE ALERTS & EVENT REGISTER':'புயல் எச்சரிக்கைகள் மற்றும் நிகழ்வுப் பதிவு',
    'No cyclone records loaded yet. Select Refresh sources.':'புயல் பதிவுகள் இன்னும் ஏற்றப்படவில்லை. மூலங்களைப் புதுப்பிக்கவும்.',
    'Live refresh failed. Showing this browser’s previously cached records.':'நேரடி புதுப்பிப்பு தோல்வியடைந்தது. இந்த உலாவியில் முன்பு சேமிக்கப்பட்ட பதிவுகள் காட்டப்படுகின்றன.',
    'FORECAST CONTEXT AND HISTORICAL ARCHIVES':'முன்னறிவிப்பு சூழலும் வரலாற்றுக் காப்பகங்களும்',
    'The headline metrics and first charts show short-range weather forecast context, not a climate normal.':'முக்கிய அளவீடுகளும் முதல் விளக்கப்படங்களும் குறுகியகால வானிலை முன்னறிவிப்பைக் காட்டுகின்றன; நீண்டகால காலநிலை சராசரியை அல்ல.',
    'HISTORICAL CLIMATE ARCHIVE · REAL STORED RECORDS':'வரலாற்று காலநிலை காப்பகம் · உண்மையில் சேமிக்கப்பட்ட பதிவுகள்',
    'CLIMATE INTELLIGENCE · SCIENTIFIC ANALYSIS FRAMEWORK':'காலநிலை நுண்ணறிவு · அறிவியல் பகுப்பாய்வு அமைப்பு',
    'TEMPERATURE & HEAT EXTREMES':'வெப்பநிலை மற்றும் தீவிர வெப்பநிலைகள்',
    'RAINFALL & WATER CYCLE':'மழைப்பொழிவு மற்றும் நீர்ச் சுழற்சி',
    'ATMOSPHERIC CIRCULATION':'வளிமண்டலச் சுழற்சி',
    'CLIMATE IMPACT & COMPOUND HAZARDS':'காலநிலை தாக்கமும் இணைந்த பேரிடர்களும்',
    'HISTORICAL CLIMATE · BASELINES · ANOMALIES':'வரலாற்றுக் காலநிலை · அடிப்படை அளவுகள் · விலகல்கள்',
    'HISTORICAL DATA WORKFLOW':'வரலாற்றுத் தரவு செயல்முறை',
    'STATISTICAL METHODS':'புள்ளியியல் முறைகள்',
    'DATA SOURCES & EVIDENCE STATUS':'தரவு மூலங்களும் ஆதார நிலையும்',
    'SCIENTIFIC LIMITATION — NO UNSUPPORTED CLIMATE CLAIMS':'அறிவியல் வரம்பு — ஆதாரமற்ற காலநிலை கூற்றுகள் வேண்டாம்',
    'Weather is not climate.':'வானிலை என்பது காலநிலை அல்ல.',
    'INDIA OFFICIAL WARNING NETWORK · SOURCE COVERAGE':'இந்திய அதிகாரப்பூர்வ எச்சரிக்கை வலைப்பின்னல் · மூலத் தரவு பரப்பு',
    'OFFICIAL WARNING MESSAGES · ORIGINAL TEXT':'அதிகாரப்பூர்வ எச்சரிக்கை செய்திகள் · அசல் உரை',
    'Original CAP messages, source sender, affected area, issue time and validity where supplied.':'அசல் CAP செய்திகள், மூல அனுப்புநர், பாதிக்கப்பட்ட பகுதி, வெளியீட்டு நேரம் மற்றும் வழங்கப்பட்ட செல்லுபடிக் காலம்.',
    'ALL-HAZARD SITUATIONAL AWARENESS':'அனைத்து பேரிடர்களுக்கான நிலை விழிப்புணர்வு',
    'Current event records, source status and last-known offline cache.':'தற்போதைய நிகழ்வுப் பதிவுகள், மூல நிலை மற்றும் கடைசியாகச் சேமிக்கப்பட்ட இணையமற்ற தரவு.',
    'GLOBAL MULTI-HAZARD EVENT REGISTER':'உலகளாவிய பல பேரிடர் நிகழ்வுப் பதிவு',
    'Select Refresh all hazards to retrieve records.':'பதிவுகளைப் பெற அனைத்து பேரிடர்களையும் புதுப்பிக்கவும் என்பதைத் தேர்ந்தெடுக்கவும்.'
  });

  Object.assign(I18N.hi, {
    'Science readiness could not be loaded because Supabase is not connected.':'Supabase कनेक्ट नहीं है, इसलिए वैज्ञानिक डेटा की तैयारी लोड नहीं हो सकी।',
    'Loading station, archive, flood-inventory and model-evaluation counts…':'स्टेशन, संग्रह, बाढ़ सूची और मॉडल मूल्यांकन की गणनाएँ लोड हो रही हैं…',
    'No publishable weather-verification metrics yet.':'मौसम पूर्वानुमान सत्यापन के प्रकाशित करने योग्य आँकड़े अभी उपलब्ध नहीं हैं।',
    'No accepted matched samples':'कोई स्वीकृत मिलान नमूना नहीं',
    'REFERENCE SOURCE':'संदर्भ स्रोत','LEAD-TIME BREAKDOWN':'पूर्वानुमान अवधि के अनुसार विभाजन',
    'QUALITY NOTE':'गुणवत्ता टिप्पणी','Sample-size caution':'नमूना आकार के बारे में सावधानी',
    'FLOOD INVENTORY EVENTS':'बाढ़ सूची की घटनाएँ','DATE-PARSED EVENTS':'तारीख पहचानी गई घटनाएँ',
    'VERIFIED COORDINATE EVENTS':'सत्यापित निर्देशांक वाली घटनाएँ',
    'MODEL COMPARISON RUNS':'मॉडल तुलना रन','EVENT-LEVEL SCORE ROWS':'घटना-स्तर स्कोर रिकॉर्ड',
    'Why flood scores are unavailable':'बाढ़ स्कोर उपलब्ध क्यों नहीं हैं?',
    'HOW TO READ THESE RESULTS':'इन परिणामों को कैसे समझें',
    'Mean absolute error in the measurement unit. Lower is better for the matched sample.':'मापन की इकाई में औसत निरपेक्ष त्रुटि। मिलान किए गए नमूने में कम मान बेहतर है।',
    'Not calculated. These require independent event labels and an agreed spatial/temporal matching rule.':'गणना नहीं की गई। इसके लिए स्वतंत्र घटना लेबल और सहमत स्थानिक/समय मिलान नियम आवश्यक हैं।',
    'No validation metrics are displayed because the evidence service did not respond.':'साक्ष्य सेवा से जवाब नहीं मिलने के कारण सत्यापन आँकड़े नहीं दिखाए गए हैं।',
    '3D globe library did not load · check your internet connection':'3D ग्लोब लाइब्रेरी लोड नहीं हुई · इंटरनेट कनेक्शन जाँचें',
    'NEARBY DRAIN':'नज़दीकी नाला','DISTANCE':'दूरी','RECORDED STATUS':'दर्ज स्थिति',
    'FLOW ATTRIBUTE':'प्रवाह विशेषता','Drainage inventory query unavailable for this point.':'इस स्थान के लिए जलनिकासी सूची की जानकारी उपलब्ध नहीं है।',
    'DISTRICT FLOODED AREA':'जिले का बाढ़ग्रस्त क्षेत्र','Corrected district aggregate · not point-level':'सुधारा गया जिला-स्तरीय कुल · किसी एक स्थान का माप नहीं',
    'PERMANENT WATER':'स्थायी जलक्षेत्र','MEAN FLOOD DURATION':'बाढ़ की औसत अवधि',
    'District aggregate in imported source':'आयातित स्रोत में जिला-स्तरीय कुल',
    'Gridded terrain context':'ग्रिड आधारित भू-भाग संदर्भ',
    'HISTORICAL FLOOD EVIDENCE':'ऐतिहासिक बाढ़ साक्ष्य','CYCLONE TRACK PROXIMITY':'चक्रवात पथ की निकटता',
    'STORM / SEASON':'तूफ़ान / मौसम','CLOSEST':'सबसे नज़दीक','MAX WIND':'अधिकतम हवा',
    'BASIN':'समुद्री बेसिन',
    'No stored track point was found within 100 km in the returned archive window, or the query was unavailable.':'लौटाई गई संग्रह अवधि में 100 किमी के भीतर कोई संग्रहीत पथ बिंदु नहीं मिला, या डेटा क्वेरी उपलब्ध नहीं थी।',
    'RIVER WATER-LEVEL OBSERVATIONS':'नदी के जलस्तर के मापन','STATION / RIVER':'केंद्र / नदी',
    'LEVEL':'जलस्तर','FRESHNESS / TIME':'डेटा नवीनता / समय',
    'No station record was returned within 100 km. This does not mean there are no rivers or flood risks nearby.':'100 किमी के भीतर कोई स्टेशन रिकॉर्ड नहीं मिला। इसका अर्थ यह नहीं है कि पास में नदी या बाढ़ का जोखिम नहीं है।',
    'STORM-WATER DRAINAGE INVENTORY · 1 KM':'वर्षा-जल निकासी सूची · 1 किमी',
    'Waterlogging / stagnant-water assessment: NOT YET MODELLED.':'जलभराव / जमा पानी का आकलन: अभी मॉडल नहीं किया गया है।',
    'GLOBAL EVENT CONTEXT · SELECT A LOCATION FOR LOCAL FORECAST':'वैश्विक घटना संदर्भ · स्थानीय पूर्वानुमान के लिए स्थान चुनें',
    'Multi-hazard records':'बहु-आपदा रिकॉर्ड','Cyclone records':'चक्रवात रिकॉर्ड',
    'Last event refresh':'घटना डेटा का अंतिम अपडेट','Feed mode':'फ़ीड मोड',
    'Current temperature':'वर्तमान तापमान','Today rainfall forecast':'आज की वर्षा का पूर्वानुमान',
    'The weather row is a modelled grid estimate for one selected coordinate. It is not a worldwide average or a station observation.':'यह मौसम पंक्ति चुने गए एक निर्देशांक के लिए मॉडल-ग्रिड अनुमान है। यह विश्व औसत या मौसम केंद्र का अवलोकन नहीं है।',
    'No matching alert in the current cache. This does not mean local conditions are risk-free.':'वर्तमान कैश में कोई मेल खाती चेतावनी नहीं है। इसका अर्थ यह नहीं है कि स्थानीय जोखिम शून्य है।',
    'Seven-day forecast is not available yet.':'सात-दिन का पूर्वानुमान अभी उपलब्ध नहीं है।',
    'A bar chart makes it easier to compare which forecast days may receive more rain.':'बार चार्ट से उन दिनों की तुलना आसान होती है जिनमें अधिक वर्षा हो सकती है।',
    'The current forecast row is a model estimate for the selected location.':'वर्तमान पूर्वानुमान पंक्ति चुने गए स्थान के लिए मॉडल का अनुमान है।',
    'OPTIONAL CURRENT CONDITIONS':'वैकल्पिक वर्तमान स्थितियाँ','REFERENCE ONLY':'केवल संदर्भ के लिए',
    'Not tested. Configure WEATHERAPI_KEY in Supabase Edge Function secrets to enable this source.':'जाँचा नहीं गया। इस स्रोत को चालू करने के लिए Supabase Edge Function secrets में WEATHERAPI_KEY सेट करें।',
    'Not tested. Configure OPENWEATHER_API_KEY in Supabase Edge Function secrets to enable this source.':'जाँचा नहीं गया। इस स्रोत को चालू करने के लिए Supabase Edge Function secrets में OPENWEATHER_API_KEY सेट करें।',
    'FORECAST EVIDENCE ARCHIVE':'पूर्वानुमान साक्ष्य संग्रह',
    'A separate server-side record of hourly forecast vintages for later evaluation.':'बाद के मूल्यांकन के लिए प्रति घंटे के पूर्वानुमान संस्करणों का अलग सर्वर-साइड रिकॉर्ड।',
    'PRELIMINARY FLOOD SCREENING INDEX':'प्रारंभिक बाढ़ जोखिम जाँच सूचकांक',
    'Rainfall-trigger screening only · selected coordinate · 0–100 heuristic scale':'केवल वर्षा-आधारित प्रारंभिक जाँच · चुना गया निर्देशांक · 0–100 अनुमानित पैमाना',
    '24-hour rainfall component · 75% weight':'24 घंटे की वर्षा का घटक · 75% भार',
    'Hourly rainfall-burst component · 25% weight':'प्रति घंटा तेज़ वर्षा का घटक · 25% भार',
    'PRELIMINARY FLOOD SCREENING':'प्रारंभिक बाढ़ जोखिम जाँच',
    'Flood screening is not a validated flood prediction.':'बाढ़ जोखिम जाँच कोई सत्यापित बाढ़ पूर्वानुमान नहीं है।',
    'SUPABASE RIVER OBSERVATIONS':'SUPABASE नदी मापन',
    'Stored Tamil Nadu station records · source agency labels retained':'तमिलनाडु के संग्रहीत स्टेशन रिकॉर्ड · स्रोत एजेंसी के नाम यथावत',
    'OFFICIAL FLOOD & DISASTER WARNINGS':'आधिकारिक बाढ़ और आपदा चेतावनियाँ',
    'No river station records are stored yet.':'नदी स्टेशन रिकॉर्ड अभी संग्रहीत नहीं हैं।',
    'ORIGINAL ISSUER MESSAGE · VERBATIM':'जारीकर्ता का मूल संदेश · बिना बदलाव',
    'SAVED OFFICIAL WARNING RECORDS COULD NOT BE LOADED':'संग्रहीत आधिकारिक चेतावनी रिकॉर्ड लोड नहीं हो सके',
    'Live official bulletins and global event records, with cached last-known data when offline.':'आधिकारिक लाइव बुलेटिन और वैश्विक घटना रिकॉर्ड; ऑफ़लाइन होने पर अंतिम संग्रहीत डेटा दिखेगा।',
    'GLOBAL TRACKING MAP':'वैश्विक ट्रैकिंग मानचित्र',
    'FEED CONNECTIVITY':'फ़ीड कनेक्टिविटी','Refresh to test the feeds.':'फ़ीड जाँचने के लिए रीफ़्रेश करें।',
    'HISTORICAL BEST-TRACK ARCHIVE':'ऐतिहासिक सर्वश्रेष्ठ-पथ संग्रह',
    'CYCLONE ALERTS & EVENT REGISTER':'चक्रवात चेतावनियाँ और घटना रजिस्टर',
    'No cyclone records loaded yet. Select Refresh sources.':'चक्रवात रिकॉर्ड अभी लोड नहीं हुए। स्रोत रीफ़्रेश करें।',
    'Live refresh failed. Showing this browser’s previously cached records.':'लाइव रीफ़्रेश विफल हुआ। इस ब्राउज़र के पहले से संग्रहीत रिकॉर्ड दिखाए जा रहे हैं।',
    'FORECAST CONTEXT AND HISTORICAL ARCHIVES':'पूर्वानुमान संदर्भ और ऐतिहासिक संग्रह',
    'The headline metrics and first charts show short-range weather forecast context, not a climate normal.':'मुख्य आँकड़े और शुरुआती चार्ट अल्पकालिक मौसम पूर्वानुमान दिखाते हैं, जलवायु का सामान्य मान नहीं।',
    'HISTORICAL CLIMATE ARCHIVE · REAL STORED RECORDS':'ऐतिहासिक जलवायु संग्रह · वास्तविक संग्रहीत रिकॉर्ड',
    'CLIMATE INTELLIGENCE · SCIENTIFIC ANALYSIS FRAMEWORK':'जलवायु जानकारी · वैज्ञानिक विश्लेषण ढाँचा',
    'TEMPERATURE & HEAT EXTREMES':'तापमान और अत्यधिक गर्मी',
    'RAINFALL & WATER CYCLE':'वर्षा और जल चक्र',
    'ATMOSPHERIC CIRCULATION':'वायुमंडलीय परिसंचरण',
    'CLIMATE IMPACT & COMPOUND HAZARDS':'जलवायु प्रभाव और संयुक्त जोखिम',
    'HISTORICAL CLIMATE · BASELINES · ANOMALIES':'ऐतिहासिक जलवायु · आधार अवधि · विचलन',
    'HISTORICAL DATA WORKFLOW':'ऐतिहासिक डेटा प्रक्रिया',
    'STATISTICAL METHODS':'सांख्यिकीय विधियाँ',
    'DATA SOURCES & EVIDENCE STATUS':'डेटा स्रोत और साक्ष्य स्थिति',
    'SCIENTIFIC LIMITATION — NO UNSUPPORTED CLIMATE CLAIMS':'वैज्ञानिक सीमा — बिना साक्ष्य के जलवायु दावे नहीं',
    'Weather is not climate.':'मौसम, जलवायु नहीं है।',
    'INDIA OFFICIAL WARNING NETWORK · SOURCE COVERAGE':'भारत की आधिकारिक चेतावनी प्रणाली · स्रोत कवरेज',
    'OFFICIAL WARNING MESSAGES · ORIGINAL TEXT':'आधिकारिक चेतावनी संदेश · मूल पाठ',
    'Original CAP messages, source sender, affected area, issue time and validity where supplied.':'मूल CAP संदेश, स्रोत प्रेषक, प्रभावित क्षेत्र, जारी समय और उपलब्ध होने पर वैधता अवधि।',
    'ALL-HAZARD SITUATIONAL AWARENESS':'सभी आपदाओं की स्थिति संबंधी जानकारी',
    'Current event records, source status and last-known offline cache.':'वर्तमान घटना रिकॉर्ड, स्रोत स्थिति और अंतिम ज्ञात ऑफ़लाइन कैश।',
    'GLOBAL MULTI-HAZARD EVENT REGISTER':'वैश्विक बहु-आपदा घटना रजिस्टर',
    'Select Refresh all hazards to retrieve records.':'रिकॉर्ड प्राप्त करने के लिए सभी आपदाएँ रीफ़्रेश करें चुनें।'
  });

  Object.assign(I18N.ta, {
    'TODAY':'இன்று','HAZARDS & ALERTS':'ஆபத்துகள் மற்றும் எச்சரிக்கைகள்','EXPLORE MAPS':'வரைபடங்களை ஆராயுங்கள்','RESEARCH TOOLS':'ஆராய்ச்சிக் கருவிகள்','ACCOUNT & PLANS':'கணக்கு மற்றும் திட்டங்கள்','Advanced research modules':'மேம்பட்ட ஆராய்ச்சி கருவிகள்',
    'A SIMPLE PLACE TO START':'தொடங்குவதற்கான எளிய இடம்','Welcome to FORECASTRA':'FORECASTRA-க்கு வரவேற்கிறோம்','Explore weather and environmental risks around your selected location.':'நீங்கள் தேர்ந்தெடுத்த இடத்தின் வானிலை மற்றும் சுற்றுச்சூழல் ஆபத்துகளை ஆராயுங்கள்.',
    'Use your current location':'உங்கள் தற்போதைய இருப்பிடத்தைப் பயன்படுத்துங்கள்','If you skip this, FORECASTRA starts with Chennai, Tamil Nadu.':'இதைத் தவிர்த்தால், FORECASTRA சென்னை, தமிழ்நாட்டிலிருந்து தொடங்கும்.','Use my location':'எனது இருப்பிடத்தைப் பயன்படுத்து','What would you like to explore?':'நீங்கள் எதை ஆராய விரும்புகிறீர்கள்?',
    "Check today's weather":'இன்றைய வானிலையைப் பார்க்கவும்','Forecasts and rainfall for your location.':'உங்கள் இடத்திற்கான வானிலை முன்னறிவிப்பும் மழை விவரங்களும்.','See flood and waterlogging risk':'வெள்ளம் மற்றும் சாலை நீர்த்தேக்க ஆபத்தைப் பார்க்கவும்','Explore hazard information and waterlogging scenarios.':'ஆபத்து தகவல்களையும் சாலை நீர்த்தேக்க சூழல்களையும் ஆராயுங்கள்.',
    'Explore alerts near me':'எனக்கு அருகிலுள்ள எச்சரிக்கைகளைப் பார்க்கவும்','Open available alerts and official warning links.':'கிடைக்கும் எச்சரிக்கைகளையும் அதிகாரப்பூர்வ எச்சரிக்கை இணைப்புகளையும் திறக்கவும்.','Dismiss welcome':'வரவேற்பை மூடு','Finding your location…':'உங்கள் இருப்பிடத்தைக் கண்டறிகிறது…',
    'Location could not be accessed. Chennai remains selected.':'இருப்பிடத்தை அணுக முடியவில்லை. சென்னை தொடர்ந்து தேர்ந்தெடுக்கப்பட்டுள்ளது.','This browser does not support location access. Chennai remains selected.':'இந்த உலாவியில் இருப்பிட அணுகல் இல்லை. சென்னை தொடர்ந்து தேர்ந்தெடுக்கப்பட்டுள்ளது.'
  });
  Object.assign(I18N.hi, {
    'TODAY':'आज','HAZARDS & ALERTS':'खतरे और चेतावनियाँ','EXPLORE MAPS':'मानचित्र देखें','RESEARCH TOOLS':'शोध उपकरण','ACCOUNT & PLANS':'खाता और योजनाएँ','Advanced research modules':'उन्नत शोध मॉड्यूल',
    'A SIMPLE PLACE TO START':'शुरू करने का आसान तरीका','Welcome to FORECASTRA':'FORECASTRA में आपका स्वागत है','Explore weather and environmental risks around your selected location.':'अपने चुने हुए स्थान के मौसम और पर्यावरणीय जोखिमों को समझें।',
    'Use your current location':'अपने वर्तमान स्थान का उपयोग करें','If you skip this, FORECASTRA starts with Chennai, Tamil Nadu.':'यदि आप इसे छोड़ते हैं, तो FORECASTRA चेन्नई, तमिलनाडु से शुरू होगा।','Use my location':'मेरे स्थान का उपयोग करें','What would you like to explore?':'आप क्या देखना चाहेंगे?',
    "Check today's weather":'आज का मौसम देखें','Forecasts and rainfall for your location.':'आपके स्थान का मौसम पूर्वानुमान और वर्षा।','See flood and waterlogging risk':'बाढ़ और जलभराव का जोखिम देखें','Explore hazard information and waterlogging scenarios.':'खतरे की जानकारी और जलभराव के संभावित परिदृश्य देखें।',
    'Explore alerts near me':'मेरे आसपास की चेतावनियाँ देखें','Open available alerts and official warning links.':'उपलब्ध अलर्ट और आधिकारिक चेतावनी लिंक खोलें।','Dismiss welcome':'स्वागत संदेश बंद करें','Finding your location…':'आपका स्थान खोजा जा रहा है…',
    'Location could not be accessed. Chennai remains selected.':'स्थान उपलब्ध नहीं है। चेन्नई चयनित रहेगा।','This browser does not support location access. Chennai remains selected.':'इस ब्राउज़र में स्थान सुविधा उपलब्ध नहीं है। चेन्नई चयनित रहेगा।'
  });
  Object.assign(I18N.ta, {
    'HUMAN-SCALE GUIDE':'மனித உயர அளவுக் குறிப்பு','170 cm · head':'170 செ.மீ. · தலை','120 cm · chest':'120 செ.மீ. · மார்பு','90 cm · waist':'90 செ.மீ. · இடுப்பு','45 cm · knee':'45 செ.மீ. · முழங்கால்','5 cm · ankle':'5 செ.மீ. · கணுக்கால்',
    'Approximate adult reference · comparison only, not a person or street measurement.':'வயது வந்தோருக்கான தோராயமான ஒப்பீடு மட்டுமே; நபரின் அல்லது சாலையின் அளவீடு அல்ல.',
    'Below ankle level':'கணுக்காலுக்குக் கீழே','Around ankle level':'கணுக்கால் அளவில்','Lower-shin level':'கீழ் கால்பகுதி அளவில்','Between shin and knee level':'கால் மற்றும் முழங்காலுக்கு இடையில்','Between knee and waist level':'முழங்கால் மற்றும் இடுப்புக்கு இடையில்','Between waist and chest level':'இடுப்பு மற்றும் மார்புக்கு இடையில்','Around shoulder level':'தோள்பட்டை அளவில்','At or above the 170 cm head reference':'170 செ.மீ. தலை அளவுக்கு சமம் அல்லது அதிகம்'
  });
  Object.assign(I18N.hi, {
    'HUMAN-SCALE GUIDE':'मानव-ऊँचाई तुलना','170 cm · head':'170 सेमी · सिर','120 cm · chest':'120 सेमी · छाती','90 cm · waist':'90 सेमी · कमर','45 cm · knee':'45 सेमी · घुटना','5 cm · ankle':'5 सेमी · टखना',
    'Approximate adult reference · comparison only, not a person or street measurement.':'वयस्क की अनुमानित तुलना मात्र; यह किसी व्यक्ति या सड़क का मापा हुआ स्तर नहीं है।',
    'Below ankle level':'टखने से नीचे','Around ankle level':'टखने के आसपास','Lower-shin level':'पिंडली के निचले हिस्से तक','Between shin and knee level':'पिंडली और घुटने के बीच','Between knee and waist level':'घुटने और कमर के बीच','Between waist and chest level':'कमर और छाती के बीच','Around shoulder level':'कंधे के आसपास','At or above the 170 cm head reference':'170 सेमी सिर के संदर्भ स्तर तक या उससे ऊपर'
  });
  const originalTextNodes = new WeakMap();
  const originalAttributes = new WeakMap();
  let localeObserver = null;
  function currentLanguage() {
    return ['en','ta','hi'].includes(state.settings.language) ? state.settings.language : 'en';
  }
  function languageLocale() {
    return currentLanguage()==='ta'?'ta-IN':currentLanguage()==='hi'?'hi-IN':'en-IN';
  }
  function speechLocale() {
    return currentLanguage()==='ta'?'ta-IN':currentLanguage()==='hi'?'hi-IN':'en-IN';
  }
  function languageName(code) {
    return ({en:'English',ta:'Tamil',hi:'Hindi'})[code]||'English';
  }
  Object.assign(I18N.ta, {
    'Combined total · next 3 days':'மொத்தம் · அடுத்த 3 நாட்கள்',
    'Highest daily total':'அதிகபட்ச தினசரி மொத்தம்',
    'Highest chance · next 3 days':'அதிக வாய்ப்பு · அடுத்த 3 நாட்கள்',
    'Lowest low to highest high':'குறைந்தபட்சம் முதல் அதிகபட்சம் வரை',
    'Three-day forecast unavailable':'மூன்று நாள் முன்னறிவிப்பு கிடைக்கவில்லை',
    'Daily rainfall unavailable':'தினசரி மழைத் தரவு கிடைக்கவில்லை',
    'Forecast estimates for this location—not rain-gauge readings or official warnings.':'இந்த இடத்திற்கான முன்னறிவிப்பு மதிப்பீடு; மழைமானி அளவீடோ அதிகாரப்பூர்வ எச்சரிக்கையோ அல்ல.',
    'Quick summary':'சுருக்கம்',
    'View field meanings and limitations':'புல விளக்கங்கள் மற்றும் வரம்புகளைப் பார்'
  });
  Object.assign(I18N.hi, {
    'Combined total · next 3 days':'अगले 3 दिनों का कुल',
    'Highest daily total':'सबसे अधिक दैनिक कुल',
    'Highest chance · next 3 days':'अगले 3 दिनों में सबसे अधिक संभावना',
    'Lowest low to highest high':'न्यूनतम से अधिकतम तापमान',
    'Three-day forecast unavailable':'तीन दिनों का पूर्वानुमान उपलब्ध नहीं',
    'Daily rainfall unavailable':'दैनिक वर्षा डेटा उपलब्ध नहीं',
    'Forecast estimates for this location—not rain-gauge readings or official warnings.':'इस स्थान का पूर्वानुमान है—वर्षामापी माप या आधिकारिक चेतावनी नहीं।',
    'Quick summary':'संक्षिप्त सारांश',
    'View field meanings and limitations':'फ़ील्ड का अर्थ और सीमाएँ देखें'
  });
  function tr(value) {
    const language = currentLanguage();
    return language === 'en' ? value : (I18N[language]?.[value] || value);
  }
  function escapeRegExp(value) {
    const specials = '.*+?^' + String.fromCharCode(36) + '{}()|[]\\';
    return String(value).split('').map(character => specials.includes(character) ? '\\' + character : character).join('');
  }
  function translateValue(value) {
    const dictionary = I18N[currentLanguage()];
    if (!dictionary) return value;
    let output = String(value);
    const entries = Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length);
    for (const [source,target] of entries) {
      const pattern = new RegExp('(^|[^A-Za-z])' + escapeRegExp(source) + '(?=$|[^A-Za-z])', 'gi');
      output = output.replace(pattern, (_match,prefix)=>prefix+target);
    }
    return output;
  }
  function localizeTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    if (!originalTextNodes.has(node)) originalTextNodes.set(node, node.nodeValue);
    const source = originalTextNodes.get(node) || '';
    const translated = currentLanguage() === 'en' ? source : translateValue(source);
    if (node.nodeValue !== translated) node.nodeValue = translated;
  }
  function localizeElement(element) {
    if (!element || element.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/.test(element.tagName)) return;
    const attrs = ['placeholder','title','aria-label','aria-description','alt'];
    let originals = originalAttributes.get(element);
    if (!originals) { originals = {}; originalAttributes.set(element, originals); }
    attrs.forEach(name=>{
      if (!element.hasAttribute(name)) return;
      if (!(name in originals)) originals[name] = element.getAttribute(name);
      const source = originals[name] || '';
      const translated = currentLanguage() === 'en' ? source : translateValue(source);
      if (element.getAttribute(name) !== translated) element.setAttribute(name, translated);
    });
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/.test(node.parentElement.tagName)) continue;
      localizeTextNode(node);
    }
  }
  function applyInterfaceLanguage() {
    const language = currentLanguage();
    document.documentElement.lang = language === 'ta' ? 'ta' : language === 'hi' ? 'hi' : 'en';
    document.querySelectorAll('[data-language]').forEach(button=>{
      const active=button.dataset.language===language;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
      button.title=languageName(button.dataset.language);
      button.setAttribute('aria-label',languageName(button.dataset.language));
    });
    const switcher=$('languageSwitcher');
    if(switcher)switcher.setAttribute('aria-label','Choose language');
    localizeElement(document.body);
    clockTick();
    refreshAiVoiceSelector();
    if(state.recognition)state.recognition.lang=speechLocale();
    if (!localeObserver && document.body) {
      localeObserver = new MutationObserver(records=>{
        records.forEach(record=>{
          if (record.type === 'characterData') localizeTextNode(record.target);
          record.addedNodes?.forEach(node=>{
            if (node.nodeType === 3) localizeTextNode(node);
            else if (node.nodeType === 1) localizeElement(node);
          });
        });
      });
      localeObserver.observe(document.body,{subtree:true,childList:true,characterData:true});
    }
  }
  function setInterfaceLanguage(language) {
    state.settings.language = ['en','ta','hi'].includes(language) ? language : 'en';
    localStorage.setItem('forecastraSettings', JSON.stringify(state.settings));
    window.speechSynthesis?.cancel();
    applyInterfaceLanguage();
    updateAccountAccessButton();updateAccessBanner();
    renderPage();
    updateAIUsagePanel();
    statusToast('Language updated.');
  }

  const DAY = 86400000;
  const runtimeConfig = window.FORECASTRA_CONFIG || {};
  const apiBaseUrl = '';
  function resolveApiUrl(url) { return url; }
  // Open-Meteo returns date-only daily values in the selected coordinate's
  // local calendar. Format them as UTC calendar components to prevent the
  // browser's own timezone from shifting the displayed day.
  function selectedTimeZone() { return state.weather?.timezone || 'Asia/Kolkata'; }
  function datePartsInZone(date = new Date(), zone = selectedTimeZone()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date);
    const get = type => parts.find(part => part.type === type)?.value || '00';
    return { year: Number(get('year')), month: Number(get('month')), day: Number(get('day')) };
  }
  function isoDate(date = new Date()) {
    const p = datePartsInZone(date);
    return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;
  }
  function dateAgo(days) {
    const p = datePartsInZone();
    const d = new Date(Date.UTC(p.year, p.month - 1, p.day - Number(days), 12));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function formatDateOnly(value, locale = languageLocale(), options = {}) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    if (!match) return '—';
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2])-1, Number(match[3]), 12));
    return new Intl.DateTimeFormat(locale, { timeZone:'UTC', ...options }).format(date);
  }
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const num = (value, digits = 1) => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(digits);
  const statusToast = (message, error = false) => {
    const node = document.createElement('div'); node.className = 'toast' + (error ? ' error' : ''); node.textContent = translateValue(message);
    $('toastRegion').append(node); setTimeout(() => node.remove(), 4200);
  };
  function dailyLimitMessage(reason) {
    const lang=currentLanguage();
    if(reason==='advanced_graphs'){
      if(lang==='ta')return 'இன்றைய 3 மேம்பட்ட வரைபடங்களையும் பயன்படுத்திவிட்டீர்கள். எளிய வரைபடங்கள் தொடர்ந்து இலவசம். நாளை நள்ளிரவு 12 மணிக்கு மீண்டும் கிடைக்கும்.';
      if(lang==='hi')return 'आज के 3 उन्नत ग्राफ़ इस्तेमाल हो चुके हैं। सरल चार्ट मुफ़्त रहेंगे। सीमा रात 12 बजे IST पर रीसेट होगी।';
      return "You've used today's 3 advanced graphs. Simple charts are still free. Your limit resets at 12:00 AM IST.";
    }
    if(lang==='ta')return 'இன்றைய 10 Research AI கேள்விகளையும் பயன்படுத்திவிட்டீர்கள். நாளை நள்ளிரவு 12 மணிக்கு மீண்டும் பயன்படுத்தலாம்.';
    if(lang==='hi')return 'आज के 10 Research AI प्रश्न इस्तेमाल हो चुके हैं। आप रात 12 बजे IST के बाद फिर से उपयोग कर सकते हैं।';
    return "You've used today's 10 Research AI questions. Your limit resets at 12:00 AM IST.";
  }
  function updateAIUsagePanel() {
    if(!$('aiUsagePanel'))return;
    const lang=currentLanguage(),usage=state.dailyUsage;
    if(!usage){
      $('aiUsageAiLabel').textContent=lang==='ta'?'ஆராய்ச்சி AI':'Research AI';
      $('aiUsageAiRemaining').textContent=lang==='ta'?'நிலை தெரியவில்லை':lang==='hi'?'स्थिति उपलब्ध नहीं':'Status unavailable';
      $('aiUsageGraphLabel').textContent=lang==='ta'?'மேம்பட்ட வரைபடங்கள்':lang==='hi'?'उन्नत ग्राफ़':'Advanced graphs';
      $('aiUsageGraphRemaining').textContent='—';
      $('aiUsageSimpleLabel').textContent=lang==='ta'?'எளிய வரைபடங்கள்':lang==='hi'?'सरल चार्ट':'Simple charts';
      $('aiUsageSimpleValue').textContent=lang==='ta'?'வரம்பில்லை':lang==='hi'?'असीमित':'Unlimited';
      $('aiUsageReset').textContent=lang==='ta'?'நள்ளிரவு IST-இல் மீட்டமைக்கப்படும்':lang==='hi'?'आधी रात IST पर रीसेट':'Resets daily at midnight IST';
      return;
    }
    if(usage.owner_access===true){
      $('aiUsageAiLabel').textContent=lang==='ta'?'ஆராய்ச்சி AI · உரிமையாளர்':'Research AI · Owner';
      $('aiUsageAiRemaining').textContent=lang==='ta'?'வரம்பில்லை':lang==='hi'?'असीमित':'Unlimited';
      $('aiUsageGraphLabel').textContent=lang==='ta'?'மேம்பட்ட வரைபடங்கள்':'Advanced graphs';
      $('aiUsageGraphRemaining').textContent=lang==='ta'?'வரம்பில்லை':lang==='hi'?'असीमित':'Unlimited';
      $('aiUsageSimpleLabel').textContent=lang==='ta'?'எளிய வரைபடங்கள்':'Simple charts';
      $('aiUsageSimpleValue').textContent=lang==='ta'?'வரம்பில்லை':lang==='hi'?'असीमित':'Unlimited';
      $('aiUsageReset').textContent=lang==='ta'?'உரிமையாளர் அணுகல் · தினசரி வரம்பில்லை':'Owner access · no daily quota';
      return;
    }
    const ai=usage.research_ai||{},graphs=usage.advanced_graphs||{};
    $('aiUsageAiLabel').textContent=lang==='ta'?'ஆராய்ச்சி AI':'Research AI';
    $('aiUsageAiRemaining').textContent=lang==='ta'?('AI கேள்விகள்: '+ai.remaining+'/'+ai.limit+' மீதம்'):lang==='hi'?('AI प्रश्न: '+ai.remaining+'/'+ai.limit+' शेष'):('AI questions: '+ai.remaining+'/'+ai.limit+' left');
    $('aiUsageGraphLabel').textContent=lang==='ta'?'மேம்பட்ட வரைபடங்கள்':lang==='hi'?'उन्नत ग्राफ़':'Advanced graphs';
    $('aiUsageGraphRemaining').textContent=lang==='ta'?('மேம்பட்ட வரைபடங்கள்: '+graphs.remaining+'/'+graphs.limit+' மீதம்'):lang==='hi'?('उन्नत ग्राफ़: '+graphs.remaining+'/'+graphs.limit+' शेष'):('Advanced graphs: '+graphs.remaining+'/'+graphs.limit+' left');
    $('aiUsageSimpleLabel').textContent=lang==='ta'?'எளிய வரைபடங்கள்':lang==='hi'?'सरल चार्ट':'Simple charts';
    $('aiUsageSimpleValue').textContent=lang==='ta'?'வரம்பில்லை':lang==='hi'?'असीमित':'Unlimited';
    const reset=usage.resets_at?new Date(usage.resets_at):null;
    const resetTime=reset&&!Number.isNaN(reset.getTime())?new Intl.DateTimeFormat(languageLocale(),{hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'}).format(reset):'12:00 AM';
    const remainingMs=reset&&!Number.isNaN(reset.getTime())?Math.max(0,reset.getTime()-Date.now()):0;
    const hours=Math.floor(remainingMs/3600000),minutes=Math.floor((remainingMs%3600000)/60000);
    $('aiUsageReset').textContent=lang==='ta'?'இன்னும் '+hours+' மணி '+minutes+' நிமிடங்களில் · '+resetTime+' IST':lang==='hi'?'रीसेट में '+hours+' घंटे '+minutes+' मिनट · '+resetTime+' IST':'Resets in '+hours+'h '+minutes+'m · '+resetTime+' IST';
  }
  async function refreshDailyUsage() {
    const requestAccessToken=state.authSession?.access_token||null;
    const requestId=state.dailyUsageRequestId+1;
    try {
      await getJSON('/api/ai-usage',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
    } catch(error) {
      console.warn('Daily usage status unavailable:',error?.message||error);
      if(requestAccessToken===(state.authSession?.access_token||null)&&requestId===state.dailyUsageRequestId){
        state.dailyUsage=null;
        updateAIUsagePanel();
      }
    }
  }
  const AI_REQUEST_MAX_BYTES = 40_000;
  const AI_CONTEXT_MAX_BYTES = 18_000;
  const aiUtf8Length = value => new TextEncoder().encode(String(value ?? '')).length;
  function aiUtf8Trim(value,maxBytes) {
    const text=String(value ?? '');
    let result='',used=0;
    for(const character of text) {
      const bytes=aiUtf8Length(character);
      if(used+bytes>maxBytes)break;
      result+=character;used+=bytes;
    }
    return result;
  }
  function compactAIContextValue(value,key='',depth=0,strict=false) {
    if(value===null||value===undefined||typeof value==='number'||typeof value==='boolean')return value;
    if(typeof value==='string') {
      const longText=/description|message|instruction|excerpt|limitation|note|error|reason|headline|title/i.test(key);
      const limit=strict?(longText?150:110):(longText?340:240);
      return aiUtf8Trim(value,limit);
    }
    if(depth>=8)return '[nested detail omitted to keep the AI request compact]';
    if(Array.isArray(value)) {
      let limit=strict?3:6;
      if(/officialAlerts/i.test(key))limit=strict?2:4;
      else if(/sampleRows/i.test(key))limit=strict?1:3;
      else if(/track|forecastTrack|observedTrack/i.test(key))limit=strict?2:4;
      else if(/daily|hourly|records|events|examples|sources|models/i.test(key))limit=strict?4:8;
      return value.slice(0,limit).map(item=>compactAIContextValue(item,key+'Item',depth+1,strict));
    }
    if(typeof value==='object') {
      const result={};
      const entries=Object.entries(value);
      const maxKeys=strict?14:32;
      for(const [childKey,childValue] of entries) {
        if(result && Object.keys(result).length>=maxKeys)break;
        // The backend already contains the full scientific-safety prompt.
        // Do not resend duplicate guidelines or full CAP source message bodies.
        if(childKey==='researchAssistantGuidelines'||childKey==='original_message'||
           childKey==='original_description'||childKey==='original_instruction')continue;
        result[childKey]=compactAIContextValue(childValue,childKey,depth+1,strict);
      }
      return result;
    }
    return String(value);
  }
  function compactAIContextForRequest(context,strict=false) {
    if(context===null||context===undefined)return {};
    if(typeof context==='string')return aiUtf8Trim(context,AI_CONTEXT_MAX_BYTES);
    let compact=compactAIContextValue(context,'context',0,strict);
    if(aiUtf8Length(JSON.stringify(compact))<=AI_CONTEXT_MAX_BYTES)return compact;
    compact=compactAIContextValue(context,'context',0,true);
    if(aiUtf8Length(JSON.stringify(compact))<=AI_CONTEXT_MAX_BYTES)return compact;
    // Last-resort priority pass: preserve location, current conditions, graph
    // values and source evidence before optional uploaded-file examples.
    const priorities=['location','selectedLocation','responseLanguage','retrievedAt','timezone',
      'geographicCoverage','weatherRetrievedAt','weatherRefreshError','current','researchGraphData',
      'daily','elevationM','screeningIndicators','interconnectedModuleEvidence',
      'databaseContext','dataCatalog','uploadedWeatherDocument','uploadedDataset'];
    const source=context&&typeof context==='object'?context:{};
    const minimal={};
    for(const key of priorities) {
      if(!(key in source))continue;
      const candidate=compactAIContextValue(source[key],key,0,true);
      const next={...minimal,[key]:candidate};
      if(aiUtf8Length(JSON.stringify(next))<=AI_CONTEXT_MAX_BYTES)minimal[key]=candidate;
    }
    return minimal;
  }
  function prepareAIRequestBody(sourceBody={}) {
    const body={...sourceBody};
    body.question=aiUtf8Trim(body.question,10_000);
    body.context=compactAIContextForRequest(body.context);
    body.history=Array.isArray(body.history)
      ? body.history.slice(-4)
        .filter(message=>message&&['user','assistant'].includes(message.role))
        .map(message=>({role:message.role,content:aiUtf8Trim(message.content,450)}))
      : [];
    let bytes=aiUtf8Length(JSON.stringify(body));
    if(bytes>AI_REQUEST_MAX_BYTES) {
      body.context=compactAIContextForRequest(sourceBody.context,true);
      body.history=body.history.slice(-2).map(message=>({role:message.role,content:aiUtf8Trim(message.content,240)}));
      bytes=aiUtf8Length(JSON.stringify(body));
    }
    if(bytes>AI_REQUEST_MAX_BYTES) {
      throw new Error('This Research AI request is still too large after automatic context reduction. Shorten the question or start a new chat.');
    }
    return body;
  }

  async function getJSON(url, options = {}) {
    if (url === '/api/ai' || url === '/api/ai-usage') {
      if (!state.supabase) throw new Error('Supabase is not configured. Check docs/config.js.');
      const requestAccessToken=state.authSession?.access_token||null;
      const usageRequestId=++state.dailyUsageRequestId;
      const requestStillCurrent=()=>requestAccessToken===(state.authSession?.access_token||null)&&
        (usageRequestId===null||usageRequestId===state.dailyUsageRequestId);
      let body = options.body ? JSON.parse(options.body) : {};
      if(url === '/api/ai-usage') body.action='usage';
      else {
        body.language = currentLanguage();
        body = prepareAIRequestBody(body);
      }
      const { data, error } = await state.supabase.functions.invoke('forecastra-ai', { body });
      if (error) {
        let payload=null;
        try {
          const response = error.context;
          if (response && typeof response.clone === 'function') payload = await response.clone().json();
        } catch (_) {}
        if(payload?.usage&&requestStillCurrent()){state.dailyUsage=payload.usage;updateAIUsagePanel();}
        if(payload?.code==='DAILY_LIMIT_REACHED'){
          const limitError=new Error(dailyLimitMessage(payload.reason));
          limitError.code=payload.code;
          limitError.reason=payload.reason;
          throw limitError;
        }
        throw new Error(payload?.error || error.message || 'FORECASTRA AI request failed.');
      }
      if (data?.usage&&requestStillCurrent()) {
        state.dailyUsage=data.usage;
        updateAIUsagePanel();
      }
      if (data?.error) throw new Error(data.error);
      return data;
    }
    if (url.startsWith('/api/vc?')) {
      if (!state.supabase) throw new Error('Supabase is not configured. Check docs/config.js.');
      const parsed = new URL(url, window.location.origin);
      const body = {
        lat: Number(parsed.searchParams.get('lat')),
        lon: Number(parsed.searchParams.get('lon')),
        start: parsed.searchParams.get('start') || 'last30days',
        end: parsed.searchParams.get('end') || ''
      };
      const { data, error } = await state.supabase.functions.invoke('forecastra-visual-crossing', { body });
      if (error) throw new Error(error.message || 'Visual Crossing function request failed.');
      if (data?.error) throw new Error(data.error);
      return data;
    }
    if (url.startsWith('/api/')) throw new Error('This optional provider is not connected in the GitHub + Supabase edition.');
    const requestOptions={...options};
    if(!requestOptions.signal&&typeof AbortSignal!=='undefined'&&AbortSignal.timeout)requestOptions.signal=AbortSignal.timeout(15000);
    const response=await fetch(resolveApiUrl(url),requestOptions);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.reason || `Request failed (${response.status})`);
    return data;
  }
  function weatherDescription(code) {
    const map = {0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Depositing rime fog',51:'Light drizzle',53:'Drizzle',55:'Dense drizzle',56:'Freezing drizzle',57:'Dense freezing drizzle',61:'Slight rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Heavy freezing rain',71:'Slight snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Rain showers',81:'Rain showers',82:'Violent rain showers',85:'Snow showers',86:'Heavy snow showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};
    return map[code] || 'Conditions unavailable';
  }
  function currentData() { return state.weather?.current || null; }
  function dailyForecastIndices(daily, limit = 7) {
    if (!Array.isArray(daily?.time) || !daily.time.length) return [];
    const today = isoDate();
    let first = daily.time.findIndex(date => date >= today);
    if (first < 0) first = Math.max(0, daily.time.length - 1);
    return daily.time.slice(first, first + Math.max(1, limit)).map((_, offset) => first + offset);
  }
  function currentDailyIndex(daily) {
    if (!Array.isArray(daily?.time) || !daily.time.length) return -1;
    const today = isoDate();
    const exact = daily.time.indexOf(today);
    if (exact >= 0) return exact;
    const next = daily.time.findIndex(date => date >= today);
    return next >= 0 ? next : 0;
  }
  function currentHourlyIndex(weather = state.weather) {
    const times = weather?.hourly?.time || [];
    if (!times.length) return 0;
    const currentTime = weather?.current?.time || '';
    const exact = times.findIndex(time => time >= currentTime);
    if (exact >= 0) return exact;
    const today = isoDate();
    const todayStart = times.findIndex(time => time.slice(0, 10) >= today);
    return todayStart >= 0 ? todayStart : times.length - 1;
  }
  function hourlyAxisLabels(times) {
    return (times || []).map(time => {
      const date = String(time || '');
      return date.slice(0, 10) + ' ' + date.slice(11, 16);
    });
  }
  function dailyAxisLabels(daily, indices) {
    const locale=currentLanguage()==='ta'?'ta-IN':currentLanguage()==='hi'?'hi-IN':'en-IN';
    return indices.map(index => formatDateOnly(daily.time[index], locale, { weekday:'short', day:'numeric', month:'short' }));
  }
  function computeMetrics() {
    const weather=state.weather;
    if(!weather?.hourly||!weather?.current){
      state.alertMetrics={
        available:false,complete:false,red:0,orange:0,total:0,
        pastRain:null,nextRain:null,maxWind:null,
        pastRainCoverage:{valid:0,expected:24},nextRainCoverage:{valid:0,expected:72},windCoverage:{valid:0,expected:120},
        antecedent72Rain:null,forecast24MaxRain:null,peakForecastHourly:null,
        soilMoistureTop:null,soilMoistureSub:null,
        floodScreeningScore:null,floodScreeningClass:'UNAVAILABLE',rainfall24Score:null,hourlyBurstScore:null
      };
      state.notifications=[];
      const officialCount=(state.officialAlerts||[]).filter(item=>item.status==='active').length;
      if($('navAlertCount'))$('navAlertCount').textContent=String(officialCount);
      $('bellDot')?.parentElement?.classList.toggle('has-alert',officialCount>0);
      return;
    }
    const nowIndex=currentHourlyIndex(weather);
    const precipitation=Array.isArray(weather.hourly.rain)?weather.hourly.rain:(Array.isArray(weather.hourly.precipitation)?weather.hourly.precipitation:[]);
    const windSeries=Array.isArray(weather.hourly.wind_speed_10m)?weather.hourly.wind_speed_10m:[];
    const soilTopSeries=Array.isArray(weather.hourly.soil_moisture_0_to_7cm)?weather.hourly.soil_moisture_0_to_7cm:[];
    const soilSubSeries=Array.isArray(weather.hourly.soil_moisture_7_to_28cm)?weather.hourly.soil_moisture_7_to_28cm:[];
    const pastWindow=precipitation.slice(Math.max(0,nowIndex-24),nowIndex);
    const past72Window=precipitation.slice(Math.max(0,nowIndex-72),nowIndex);
    const futureWindow=precipitation.slice(nowIndex,nowIndex+72);
    const windWindow=windSeries.slice(nowIndex,nowIndex+120);
    const isFiniteValue=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value));
    const finiteValues=values=>values.filter(isFiniteValue).map(Number);
    const sumComplete=values=>values.length>0&&values.every(isFiniteValue)?values.reduce((sum,value)=>sum+Number(value),0):null;
    const pastValues=finiteValues(pastWindow);
    const futureValues=finiteValues(futureWindow);
    const futureWinds=finiteValues(windWindow);
    const pastRainCoverage={valid:pastValues.length,expected:24};
    const nextRainCoverage={valid:futureValues.length,expected:72};
    const windCoverage={valid:futureWinds.length,expected:120};
    const pastRain=pastWindow.length===24&&pastValues.length===24?pastValues.reduce((sum,value)=>sum+value,0):null;
    const antecedent72Rain=past72Window.length===72?sumComplete(past72Window):null;
    const nextRain=futureWindow.length===72&&futureValues.length===72?futureValues.reduce((sum,value)=>sum+value,0):null;
    const maxWind=windWindow.length===120&&futureWinds.length===120?Math.max(...futureWinds):null;
    const peakForecastHourly=futureWindow.length===72&&futureValues.length===72?Math.max(...futureValues):null;
    let forecast24MaxRain=null,forecast24CompleteWindows=0;
    for(let start=nowIndex;start+24<=Math.min(precipitation.length,nowIndex+72);start++){
      const window=precipitation.slice(start,start+24);
      const total=sumComplete(window);
      if(total===null)continue;
      forecast24CompleteWindows++;
      if(forecast24MaxRain===null||total>forecast24MaxRain)forecast24MaxRain=total;
    }
    const soilTop=isFiniteValue(soilTopSeries[nowIndex])?Number(soilTopSeries[nowIndex]):null;
    const soilSub=isFiniteValue(soilSubSeries[nowIndex])?Number(soilSubSeries[nowIndex]):null;
    const interpolate=(value,points)=>{
      if(!Number.isFinite(value))return null;
      if(value<=points[0][0])return points[0][1];
      for(let i=1;i<points.length;i++){
        const left=points[i-1],right=points[i];
        if(value<=right[0]){
          const fraction=(value-left[0])/(right[0]-left[0]);
          return left[1]+fraction*(right[1]-left[1]);
        }
      }
      return points[points.length-1][1];
    };
    const reference24hRain=pastRain===null||forecast24MaxRain===null?null:Math.max(pastRain,forecast24MaxRain);
    const rainfall24Score=reference24hRain===null?null:interpolate(reference24hRain,[[0,0],[15.6,15],[64.5,35],[115.6,65],[204.5,100]]);
    const hourlyBurstScore=peakForecastHourly===null?null:interpolate(peakForecastHourly,[[0,0],[10,20],[20,45],[30,65],[50,85],[100,100]]);
    const floodScreeningScore=rainfall24Score===null||hourlyBurstScore===null?null:Math.round(Math.max(0,Math.min(100,(rainfall24Score*.75)+(hourlyBurstScore*.25))));
    let floodScreeningClass='UNAVAILABLE';
    if(floodScreeningScore!==null){
      floodScreeningClass=floodScreeningScore<20?'LOW':floodScreeningScore<40?'GUARDED':floodScreeningScore<60?'ELEVATED':floodScreeningScore<80?'HIGH':'VERY HIGH';
    }
    const complete=[pastRain,nextRain,maxWind].every(value=>value!==null&&Number.isFinite(value));
    const available=pastRain!==null||nextRain!==null||maxWind!==null;
    state.alertMetrics={
      available,complete,
      missingInputs:[
        pastRain===null?'complete recent 24-hour precipitation window':null,
        nextRain===null?'complete forecast 72-hour precipitation window':null,
        maxWind===null?'complete next-120-hour wind window':null,
        forecast24MaxRain===null?'at least one complete forecast 24-hour rainfall window':null,
        peakForecastHourly===null?'complete next-72-hour hourly rainfall window':null
      ].filter(Boolean),
      pastRainCoverage,nextRainCoverage,windCoverage,
      antecedent72Rain,forecast24MaxRain,forecast24CompleteWindows,peakForecastHourly,
      soilMoistureTop:soilTop,soilMoistureSub:soilSub,
      reference24hRain,rainfall24Score,hourlyBurstScore,floodScreeningScore,floodScreeningClass,
      red:0,orange:0,total:0,pastRain,nextRain,maxWind
    };
    state.notifications=[];
    const officialCount=(state.officialAlerts||[]).filter(item=>item.status==='active').length;
    if($('navAlertCount'))$('navAlertCount').textContent=String(officialCount);
    $('bellDot')?.parentElement?.classList.toggle('has-alert',officialCount>0);
  }
  function getResearchOwnerToken() {
    try {
      const key='forecastraResearchOwnerToken';
      let token=localStorage.getItem(key);
      if(token && /^[a-f0-9]{64}$/i.test(token)) return token;
      if(!window.crypto?.getRandomValues) return null;
      const bytes=new Uint8Array(32);
      window.crypto.getRandomValues(bytes);
      token=Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(key,token);
      return token;
    } catch(error) {
      console.warn('Persistent Research AI storage is unavailable in this browser:',error?.message||error);
      return null;
    }
  }
  async function loadConfig() {
    // Only public browser-safe values belong in config.js. Private API secrets stay server-side.
    state.config = {
      supabaseUrl: runtimeConfig.supabaseUrl || '',
      supabaseAnonKey: runtimeConfig.supabaseAnonKey || '',
      cesiumToken: runtimeConfig.cesiumToken || '',
      mapillaryAccessToken: runtimeConfig.mapillaryAccessToken || '',
      googlePhotorealistic3DTilesKey: runtimeConfig.googlePhotorealistic3DTilesKey || '',
      groqConfigured: false,
      groqModel: runtimeConfig.groqModel || 'openai/gpt-oss-120b',
      visualCrossingConfigured: false,
      weatherApi2Configured: false,
      weatherApi3Configured: false,
      weatherApi2Provider: 'weatherapi',
      weatherApi3Provider: 'openweathermap'
    };
    if (state.config.supabaseUrl && state.config.supabaseAnonKey && window.supabase?.createClient) {
      try {
        state.researchOwnerToken=getResearchOwnerToken();
        const clientOptions={
          auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
          ...(state.researchOwnerToken?{global:{headers:{'x-forecastra-session-token':state.researchOwnerToken}}}:{})
        };
        state.supabase = window.supabase.createClient(state.config.supabaseUrl, state.config.supabaseAnonKey, clientOptions);
      } catch (error) { console.warn('Supabase client unavailable', error); }
    }
  }

  function updateAccountAccessButton() {
    const button=$('accountAccessButton');if(!button)return;
    const sessionUser=state.authSession?.user||null;
    const signedIn=Boolean(sessionUser?.id||state.ownerPreviewAuthEmail);
    button.textContent=translateValue(signedIn?'Sign out':'Sign in with Google');
    button.title=signedIn?translateValue('Signed in with Google · click to sign out'):translateValue('Sign in with Google to link daily Research AI usage to your account');
    button.classList.toggle('is-signed-in',signedIn);
  }
  function freeUsageDayKey() {
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const get=type=>parts.find(part=>part.type===type)?.value||'00';
    return get('year')+'-'+get('month')+'-'+get('day');
  }
  function consumeFreeDailyLimit(action,limit,label) {
    if(state.ownerPreviewAccess)return true;
    const day=freeUsageDayKey(),storageKey='forecastraFreeUsage:'+day;
    let usage=state.freeUsageDay===day?{...(state.freeUsageCounts||{})}:{};
    try {
      const stored=JSON.parse(localStorage.getItem(storageKey)||'{}');
      if(stored&&typeof stored==='object'&&!Array.isArray(stored))usage={...usage,...stored};
    } catch(error) { console.warn('Free usage counters could not be read:',error?.message||error); }
    const used=Math.max(0,Number(usage[action])||0);
    if(used>=limit) { statusToast('LIMITED ACCESS: Free access allows '+limit+' '+label+' per day. This limit resets at midnight IST.',true); return false; }
    usage[action]=used+1;state.freeUsageDay=day;state.freeUsageCounts=usage;
    try { localStorage.setItem(storageKey,JSON.stringify(usage)); } catch(error) { console.warn('Free usage counter could not be persisted; this browser session will retain the limit:',error?.message||error); }
    return true;
  }
  function updateAccessBanner() {
    const message=$('accessBannerMessage'),badge=$('accessBannerBadge');if(!message)return;
    if(state.ownerPreviewAccess){message.textContent=translateValue('Owner access active · no daily Research AI or advanced-graph cap.');if(badge)badge.textContent=translateValue('OWNER ACCESS');}
    else{message.textContent=translateValue('Limited access · 10 AI questions/day · 3 AI graphs/day · 15 location searches/day · 5 archive queries/day · 3 uploads/day · 3 report exports/day.');if(badge)badge.textContent=translateValue('LIMITED ACCESS');}
  }
  async function refreshWorkspacePreviewEntitlement() {
    if(!state.supabase){
      state.ownerPreviewAccess=false;state.studentPlusAccess=false;state.ownerPreviewAuthLoading=false;
      state.ownerPreviewAuthStatus='unavailable';state.ownerPreviewAuthEmail=null;
      state.ownerPreviewAuthError='The sign-in service is not configured.';
      return false;
    }
    state.ownerPreviewAuthLoading=true;state.ownerPreviewAuthError=null;
    try {
      const {data:sessionData,error:sessionError}=await state.supabase.auth.getSession();
      if(sessionError)throw sessionError;
      const session=sessionData?.session||null;
      state.authSession=session;
      if(!session?.access_token){
        state.ownerPreviewAccess=false;state.studentPlusAccess=false;state.ownerPreviewAuthEmail=null;state.ownerPreviewAuthStatus='signed_out';
        return false;
      }
      const {data:userData,error:userError}=await state.supabase.auth.getUser();
      if(userError)throw userError;
      const user=userData?.user||null;
      state.ownerPreviewAuthEmail=user?.email||null;
      if(!user){
        state.ownerPreviewAccess=false;state.studentPlusAccess=false;state.ownerPreviewAuthStatus='signed_out';
        return false;
      }
      const {data:allowed,error:entitlementError}=await state.supabase.rpc('has_forecastra_owner_preview');
      if(entitlementError)throw entitlementError;
      state.ownerPreviewAccess=allowed===true;
      const {data:plusAllowed,error:plusError}=await state.supabase.rpc('has_forecastra_student_plus_access');
      if(plusError)throw plusError;
      state.studentPlusAccess=plusAllowed===true;
      state.ownerPreviewAuthStatus=state.ownerPreviewAccess?'owner':state.studentPlusAccess?'student_plus':'paid_required';
      return state.studentPlusAccess;
    } catch(error) {
      state.ownerPreviewAccess=false;state.studentPlusAccess=false;
      state.ownerPreviewAuthStatus='error';
      state.ownerPreviewAuthError=error?.message||'Could not verify preview access.';
      return false;
    } finally {
      state.ownerPreviewAuthLoading=false;
      updateAccountAccessButton();updateAccessBanner();
    }
  }
  async function initializeWorkspacePreviewAuth() {
    if(!state.supabase){
      state.ownerPreviewAuthLoading=false;
      state.ownerPreviewAuthStatus='unavailable';
      state.ownerPreviewAuthError='Supabase is not configured.';
      return false;
    }
    try {
      const {data,error}=state.supabase.auth.onAuthStateChange((event,session)=>{
        state.authSession=session||null;
        state.ownerPreviewAuthEmail=session?.user?.email||null;
        if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED','USER_UPDATED'].includes(event)){
          setTimeout(async()=>{
            await refreshWorkspacePreviewEntitlement();
            await refreshDailyUsage();
            updateAccountAccessButton();updateAccessBanner();
            if(state.appStarted&&(['Research Projects','College Workspace','Plans & Access'].includes(state.page)||STUDENT_PLAN_FEATURE_PAGES.has(state.page)))renderPage();
          },0);
        }
      });
      state.authSubscription=data?.subscription||null;
    } catch(error) {
      state.ownerPreviewAuthStatus='error';
      state.ownerPreviewAuthError=error?.message||'Could not initialise Google sign-in.';
    }
    return refreshWorkspacePreviewEntitlement();
  }
  async function startOwnerPreviewGoogleSignIn() {
    if(!state.supabase){statusToast('Google sign-in is not configured yet.',true);return;}
    const returnPage=String(state.page||'Overview');
    const pathParts=window.location.pathname.split('/').filter(Boolean);
    const normalizedPath='/'+pathParts.join('/')+(window.location.pathname.endsWith('/')&&pathParts.length?'/':'');
    try {
      try{sessionStorage.setItem('forecastraWorkspaceReturnPage',returnPage);}catch{}
      const {error}=await state.supabase.auth.signInWithOAuth({
        provider:'google',
        options:{
          // Normalize GitHub Pages paths (including accidental duplicate slashes)
          // so the OAuth callback always returns to the canonical app URL.
          redirectTo:new URL(normalizedPath,window.location.origin).href,
          queryParams:{prompt:'select_account'}
        }
      });
      if(error)throw error;
    } catch(error) {
      try{sessionStorage.removeItem('forecastraWorkspaceReturnPage');}catch{}
      const authError=String(error?.message||error||'Unknown error');
      if(/unsupported provider|provider is not enabled/i.test(authError)){
        statusToast('Google sign-in is disabled in Supabase. Enable Authentication → Providers → Google and add the Google OAuth Client ID and Client Secret.',true);
      }else{
        statusToast('Google sign-in could not start: '+authError,true);
      }
    }
  }
  async function signOutOwnerPreview() {
    if(!state.supabase){statusToast('The sign-in service is unavailable.',true);return;}
    try {
      const {error}=await state.supabase.auth.signOut();
      if(error)throw error;
      state.ownerPreviewAccess=false;state.ownerPreviewAuthEmail=null;state.ownerPreviewAuthStatus='signed_out';
      await refreshDailyUsage();updateAccountAccessButton();updateAccessBanner();
      statusToast('Signed out. Daily free limits now apply to this browser session.');
      renderPage();
    } catch(error) {
      statusToast('Could not sign out: '+(error?.message||'Unknown error'),true);
    }
  }
  function ownerPreviewGoogleSignInButton(label='Continue with Google') {
    const disabled=!state.supabase||state.ownerPreviewAuthLoading;
    return '<button class="primary-btn" type="button" id="ownerPreviewGoogleSignIn" '+(disabled?'disabled':'')+'>'+escapeHTML(label)+'</button>';
  }
  function ownerPreviewStatusPanel() {
    let detail='',action='';
    if(state.studentPlusAccess){
      detail=state.ownerPreviewAccess?'<strong>Owner preview is active.</strong><p>Student Plus and College Workspace are enabled for this verified Google account.</p>':'<strong>Student Plus access is active.</strong><p>Your verified account has access to the advanced Student Plus modules.</p>';
      action=(state.ownerPreviewAccess?'<span class="owner-preview-approved">OWNER PREVIEW ACTIVE</span>':'<span class="owner-preview-approved">STUDENT PLUS ACTIVE</span>')+'<button class="secondary-btn" type="button" id="ownerPreviewGoogleSignOut">Sign out</button>';
    } else if(state.ownerPreviewAuthLoading){
      detail='<strong>Checking account access…</strong><p>The workspace opens only after Supabase verifies the Google account.</p>';
      action='<span class="workspace-status">CHECKING</span>';
    } else if(state.ownerPreviewAuthStatus==='paid_required'){
      detail='<strong>This Google account is not on the free preview list.</strong><p>Student Plus or College access is reserved for paid subscriptions for other accounts. Checkout is not active in this product preview.</p>';
      action=ownerPreviewGoogleSignInButton('Choose another Google account')+'<button class="secondary-btn" type="button" id="ownerPreviewGoogleSignOut">Sign out</button>';
    } else if(state.ownerPreviewAuthStatus==='unavailable'){
      detail='<strong>Google sign-in setup is still required.</strong><p>Enable the Google provider in Supabase Auth before the owner preview can be used.</p>';
      action='<span class="workspace-status">SETUP REQUIRED</span>';
    } else if(state.ownerPreviewAuthStatus==='error'){
      detail='<strong>Access could not be verified.</strong><p>Reload the page and try again. A verification error never grants free workspace access.</p>';
      action=ownerPreviewGoogleSignInButton('Retry Google sign-in');
    } else {
      detail='<strong>Free access is restricted to the approved owner Google account.</strong><p>Sign in with Google to verify the account. Other accounts need the paid Student Plus or College plan.</p>';
      action=ownerPreviewGoogleSignInButton();
    }
    return '<section class="content-card owner-preview-status-card"><div class="owner-preview-status-copy"><div class="eyebrow">OWNER PREVIEW · ACCOUNT ACCESS</div>'+detail+
      (state.ownerPreviewAuthEmail?'<p class="owner-preview-account">Signed in as: '+escapeHTML(state.ownerPreviewAuthEmail)+'</p>':'')+
      (state.ownerPreviewAuthError&&state.ownerPreviewAuthStatus==='error'?'<p class="owner-preview-error">'+escapeHTML(state.ownerPreviewAuthError)+'</p>':'')+
      '</div><div class="owner-preview-status-actions">'+action+'</div></section>';
  }
  function studentPlanFeatureGatePage(page) {
    const title=escapeHTML(page);
    return pageHeading(page,'Student Plus · Advanced monitoring and research')+
      '<section class="content-card" style="margin-bottom:14px;border-color:rgba(65,190,220,.28);background:linear-gradient(135deg,rgba(23,66,88,.34),rgba(13,28,45,.72))">'+
        '<div class="eyebrow">STUDENT PLUS FEATURE</div>'+
        '<h2 style="margin:8px 0">Unlock '+title+'</h2>'+
        '<p class="muted" style="line-height:1.7">This specialist module is included in FORECASTRA Student Plus. The free version keeps essential weather, public hazard information, official warning links and basic research tools available.</p>'+
        '<p class="metric-foot" style="line-height:1.7">Paid checkout is not connected yet, so a subscription cannot be purchased in this preview. No payment will be requested here.</p>'+
        '<div class="report-actions" style="margin-top:14px"><button class="primary-btn" type="button" data-go="Plans & Access">Compare plans</button><button class="secondary-btn" type="button" data-plan-copy="student">Copy Student Plus enquiry</button></div>'+
      '</section>'+ownerPreviewStatusPanel();
  }
  function ownerPreviewSessionBar(planLabel) {
    return '<div class="owner-preview-session-bar"><div><span class="owner-preview-approved">FREE OWNER PREVIEW</span><strong>'+escapeHTML(planLabel)+'</strong><span>'+escapeHTML(state.ownerPreviewAuthEmail||'Verified owner account')+'</span></div><button class="secondary-btn" type="button" id="ownerPreviewGoogleSignOut">Sign out</button></div>';
  }
  function workspaceAccessGatePage(planType) {
    const student=planType==='student',title=student?'Student Plus workspace':'College research workspace';
    const subtitle=student?'Saved student projects, evidence comparisons and research reports.':'Department projects, student submissions and teacher review.';
    let status='';
    if(state.ownerPreviewAuthLoading)status='<div class="info-strip">Checking Google account access…</div>';
    else if(state.ownerPreviewAuthStatus==='paid_required')status='<div class="info-strip warning-strip"><strong>This account needs a paid plan.</strong><br>The free preview is reserved for one approved Google account. Student Plus and College paid checkout are not active yet.</div>';
    else if(state.ownerPreviewAuthStatus==='unavailable')status='<div class="info-strip warning-strip"><strong>Google sign-in setup required.</strong><br>The Supabase Google provider and redirect URL must be enabled before the owner account can enter this workspace.</div>';
    else if(state.ownerPreviewAuthStatus==='error')status='<div class="info-strip warning-strip"><strong>Access verification failed.</strong><br>No workspace access has been granted. '+escapeHTML(state.ownerPreviewAuthError||'Please reload and retry.')+'</div>';
    else status='<div class="info-strip">Sign in with Google. The server checks the account against the private owner-preview allowlist.</div>';
    const signInLabel=state.ownerPreviewAuthEmail?'Choose another Google account':'Continue with Google';
    return pageHeading(title,subtitle)+
      '<div class="workspace-notice"><strong>PAID FEATURE · OWNER PREVIEW ACCESS</strong><p>Only the approved Google account can use both workspaces for free. Other accounts require a paid subscription. Payment checkout is not active in this preview.</p></div>'+
      '<section class="owner-preview-gate content-card"><div class="owner-preview-gate-icon">⌑</div><div class="eyebrow">ACCOUNT VERIFICATION REQUIRED</div><h2>Unlock the owner preview</h2><p>FORECASTRA checks the signed-in Google identity with Supabase. Typing an email address is not enough to unlock access.</p>'+status+
      '<div class="report-actions">'+ownerPreviewGoogleSignInButton(signInLabel)+'<button class="secondary-btn" type="button" data-go="Plans & Access">View plans</button>'+
      (state.ownerPreviewAuthEmail?'<button class="secondary-btn" type="button" id="ownerPreviewGoogleSignOut">Sign out</button>':'')+'</div></section>';
  }

  async function ensureSupabaseResearchConversation() {
    if (!state.supabase || !state.researchOwnerToken) return null;
    if (state.supabaseConversationId) return {id:state.supabaseConversationId,ownerToken:state.researchOwnerToken};
    const {data:recent,error:recentError}=await state.supabase.from('research_chat_sessions')
      .select('id').eq('owner_token',state.researchOwnerToken)
      .order('updated_at',{ascending:false}).limit(1).maybeSingle();
    if(recentError)throw recentError;
    if(recent?.id) state.supabaseConversationId=recent.id;
    else {
      const {data:created,error}=await state.supabase.from('research_chat_sessions')
        .insert({owner_token:state.researchOwnerToken,session_date:isoDate(),title:'FORECASTRA Research History'})
        .select('id').single();
      if(error)throw error;
      state.supabaseConversationId=created.id;
    }
    return {id:state.supabaseConversationId,ownerToken:state.researchOwnerToken};
  }
  async function persistSupabaseResearchMessage(role, content) {
    const conversation=await ensureSupabaseResearchConversation();
    if(!conversation)return false;
    const {error}=await state.supabase.from('research_chat_messages').insert({
      session_id:conversation.id,
      owner_token:conversation.ownerToken,
      role,
      content:String(content||'').slice(0,12000),
      model:role==='assistant'?(state.activeAIProvider+':'+(state.config.groqModel||'openai/gpt-oss-120b')):null
    });
    if(error)throw error;
    const {error:updateError}=await state.supabase.from('research_chat_sessions')
      .update({updated_at:new Date().toISOString()})
      .eq('id',conversation.id).eq('owner_token',conversation.ownerToken);
    if(updateError)throw updateError;
    return true;
  }
  async function loadSupabaseResearchHistory() {
    if(!state.supabase||!state.researchOwnerToken||state.researchHistoryLoading)return;
    const ownerTokenAtStart=state.researchOwnerToken;
    const chatLengthAtStart=state.chat.length;
    state.researchHistoryLoading=true;
    try {
      const {data:recent,error:sessionError}=await state.supabase.from('research_chat_sessions')
        .select('id').eq('owner_token',state.researchOwnerToken)
        .order('updated_at',{ascending:false}).limit(1).maybeSingle();
      if(sessionError)throw sessionError;
      if(!recent?.id)return;
      state.supabaseConversationId=recent.id;
      const {data,error}=await state.supabase.from('research_chat_messages')
        .select('role,content,created_at').eq('session_id',recent.id)
        .eq('owner_token',state.researchOwnerToken)
        .order('created_at',{ascending:true}).limit(100);
      if(error)throw error;
      if(ownerTokenAtStart!==state.researchOwnerToken)return;
      if(Array.isArray(data)&&data.length){
        const fetchedMessages=data.map(item=>({role:item.role,content:item.content,createdAt:item.created_at}));
        const newerLocalMessages=state.chat.slice(chatLengthAtStart);
        state.chat=[...fetchedMessages,...newerLocalMessages];
        localStorage.setItem('forecastraResearchChat',JSON.stringify(state.chat.slice(-60)));
        if(state.page==='Research AI')renderChatHistory();
      }
    } catch(error) {
      console.warn('Could not load saved Research AI history:',error.message);
      const status=$('aiConnectionStatus');
      if(status)status.title='Chat history could not be loaded: '+error.message;
    } finally {
      state.researchHistoryLoading=false;
    }
  }
  async function saveSupabaseDatasetAnalysis(dataset) {
    if (!dataset) return;
    // FORECASTRA is public/no-login. Keep a compact summary on this device rather
    // than writing to a missing account table or silently requiring authentication.
    try {
      const key = 'forecastraDatasetAnalyses';
      const previous = JSON.parse(localStorage.getItem(key) || '[]');
      const history = Array.isArray(previous) ? previous : [];
      history.unshift({
        fileName: String(dataset.name || 'Uploaded dataset').slice(0, 180),
        rowCount: Array.isArray(dataset.rows) ? dataset.rows.length : 0,
        columnCount: Array.isArray(dataset.columns) ? dataset.columns.length : 0,
        numericSummary: dataset.summary || {},
        savedAt: new Date().toISOString()
      });
      localStorage.setItem(key, JSON.stringify(history.slice(0, 20)));
      statusToast('Dataset summary saved locally in this browser. No sign-in or upload was used.');
    } catch (error) {
      console.warn('Local dataset summary could not be saved:', error?.message || error);
      statusToast('The analysis is available now, but this browser could not save its summary.', true);
    }
  }
  function restoreWeatherCache() {
    try {
      const cached = JSON.parse(localStorage.getItem('forecastraWeatherCache') || 'null');
      const key = state.location.lat.toFixed(4) + ',' + state.location.lon.toFixed(4);
      const savedAt = cached?.savedAt ? Date.parse(cached.savedAt) : NaN;
      if (cached?.locationKey !== key || !cached?.weather?.current ||
          !Number.isFinite(savedAt) || Date.now() - savedAt > 24 * 60 * 60 * 1000) return false;
      state.weather = cached.weather;
      state.weatherLocationKey = key;
      state.weatherFetchedAt = cached.fetchedAt || cached.savedAt;
      state.elevation = cached.elevation == null ? null : Number(cached.elevation);
      state.weatherCacheUsed = true;
      computeMetrics();
      return true;
    } catch {
      return false;
    }
  }
  async function loadWeather() {
    const { lat, lon } = state.location;
    const locationKey = lat.toFixed(4) + ',' + lon.toFixed(4);
    const params = new URLSearchParams({
      latitude: lat, longitude: lon,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m',
      hourly: 'temperature_2m,precipitation,rain,precipitation_probability,wind_speed_10m,relative_humidity_2m,cloud_cover,soil_moisture_0_to_7cm,soil_moisture_7_to_28cm',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean,cloud_cover_mean,weather_code,sunrise,sunset',
      past_days: '2', past_hours: '168', forecast_hours: '168', forecast_days: String([7,14].includes(Number(state.settings.forecastDays)) ? Number(state.settings.forecastDays) : 7), timezone: 'auto'
    });
    const weather = await getJSON(`https://api.open-meteo.com/v1/forecast?${params}`);
    if(!weather?.current||!Array.isArray(weather?.hourly?.time)||!Array.isArray(weather?.daily?.time)){
      throw new Error('Open-Meteo returned an incomplete weather response. The previous successful data has been retained.');
    }
    state.weather=weather;
    state.weatherLocationKey=locationKey;
    state.weatherFetchedAt=new Date().toISOString();
    state.weatherRefreshError=null;
    state.weatherCacheUsed=false;
    state.elevation=null;
    try {
      localStorage.setItem('forecastraWeatherCache', JSON.stringify({
        locationKey, savedAt: state.weatherFetchedAt, fetchedAt: state.weatherFetchedAt,
        weather, elevation: null
      }));
    } catch (_) { /* The live forecast remains usable when local storage is full. */ }
    computeMetrics();
    if(state.page==='Waterlogging & Stagnant Water'&&$('waterloggingRainDuration')){
      if(state.waterloggingRainModeFallback){state.waterloggingRainMode='forecast';state.waterloggingRainModeFallback=false;syncWaterloggingRainModeUI();}
      runWaterloggingRainfallModel();
    }

    // Elevation is supporting context; it must not delay forecast rendering.
    getJSON(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`, {
      signal: AbortSignal.timeout(5_500)
    }).then(elevation => {
      if (state.location.lat.toFixed(4) !== lat.toFixed(4) ||
          state.location.lon.toFixed(4) !== lon.toFixed(4)) return;
      state.elevation = elevation.elevation?.[0] ?? null;
      const elevationNode = $('overviewElevationValue');
      if (elevationNode) elevationNode.textContent = state.elevation == null ? 'Not available' : num(state.elevation,0) + ' m';
      try {
        const cached = JSON.parse(localStorage.getItem('forecastraWeatherCache') || 'null');
        if (cached?.locationKey === locationKey) {
          cached.elevation = state.elevation;
          localStorage.setItem('forecastraWeatherCache', JSON.stringify(cached));
        }
      } catch (_) {}
    }).catch(() => { /* Elevation failure must not delay or invalidate weather. */ });

    captureForecastArchive(lat,lon);
    return weather;
  }
  async function captureForecastArchive(lat=state.location.lat,lon=state.location.lon) {
    if(!state.supabase?.functions?.invoke)return null;
    const key=`${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`;
    if(state.forecastArchiveLoading&&state.forecastArchiveRequestKey===key)return null;
    state.forecastArchiveLoading=true;
    state.forecastArchiveRequestKey=key;
    state.forecastArchiveError=null;
    try{
      const {data,error}=await state.supabase.functions.invoke('forecastra-forecast-archive',{
        body:{lat:Number(lat),lon:Number(lon),locationName:state.location.name}
      });
      if(error){
        let detail='';
        try{
          const response=error.context;
          if(response&&typeof response.clone==='function'){
            const payload=await response.clone().json();
            detail=payload?.error||payload?.message||'';
          }
        }catch{}
        throw new Error(detail||error.message||'Forecast archive request failed.');
      }
      if(!data?.ok)throw new Error(data?.error||'Forecast archive returned an incomplete response.');
      if(state.location&&key===`${state.location.lat.toFixed(4)},${state.location.lon.toFixed(4)}`){
        state.forecastArchive=data;
        state.forecastArchiveLocationKey=key;
      }
      return data;
    }catch(error){
      state.forecastArchiveError=error?.message||'Forecast archive is currently unavailable.';
      console.warn('Forecast archive unavailable; live weather remains available:',state.forecastArchiveError);
      return null;
    }finally{
      if(state.forecastArchiveRequestKey===key)state.forecastArchiveLoading=false;
      if(state.location&&key===`${state.location.lat.toFixed(4)},${state.location.lon.toFixed(4)}`&&['Weather','Overview'].includes(state.page)){
        renderPage();
      }
    }
  }
function renderNoaaRawReportCharts(station) {
    const status=$('noaaRawStationStatus');
    const badge=$('noaaRawQualityBadge');
    const series=Array.isArray(station?.rawReportSeries)?station.rawReportSeries:[];
    if(!series.length){
      if(status)status.textContent=station?.rawReportSeriesError
        ? 'NOAA archive is temporarily unavailable: '+station.rawReportSeriesError
        : 'No reports are available for this archive period. Charts are left empty rather than filling missing values.';
      ['noaaTemperatureChart','noaaWindChart','noaaHumidityChart'].forEach(id=>chart(id,'bar',[],[]));
      return;
    }
    const ordered=series.filter(row=>row?.observedAt).slice().sort((a,b)=>String(a.observedAt).localeCompare(String(b.observedAt)));
    const byDay=new Map();
    const fields=['temperatureC','windSpeedMs','relativeHumidityPercent'];
    ordered.forEach(row=>{
      const day=String(row.observedAt||'').slice(0,10);
      if(!day)return;
      if(!byDay.has(day))byDay.set(day,{date:day,temperatureC:[],windSpeedMs:[],relativeHumidityPercent:[]});
      const bucket=byDay.get(day);
      fields.forEach(field=>{
        const value=row[field];
        if(value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value)))bucket[field].push(Number(value));
      });
    });
    const dailyRows=[...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date));
    const dayLabels=dailyRows.map(row=>row.date);
    const average=(values)=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
    const plot=(id,label,field,unit,color)=>{
      const values=dailyRows.map(row=>average(row[field]));
      chart(id,'bar',dayLabels,[{
        label:tr(label),
        data:values,
        backgroundColor:color+'99',
        borderColor:color,
        borderWidth:1,
        borderRadius:4
      }],{plugins:{legend:{display:false}},scales:{y:{beginAtZero:field!=='temperatureC',title:{display:true,text:tr(unit)}}}});
    };
    plot('noaaTemperatureChart','Daily average air temperature (°C)','temperatureC','Temperature (°C)','#ffad68');
    plot('noaaWindChart','Daily average wind speed (m/s)','windSpeedMs','Wind speed (m/s)','#56b9e9');
    plot('noaaHumidityChart','Daily average relative humidity (%)','relativeHumidityPercent','Relative humidity (%)','#71d6b0');
    const latest=ordered[ordered.length-1];
    const latestDate=latest?.observedAt?new Date(latest.observedAt).toISOString().replace('T',' ').slice(0,16)+' UTC':'not supplied';
    const missingQc=ordered.filter(row=>!row.qualityCode).length;
    if(status){
      if(currentLanguage()==='ta')status.textContent=ordered.length+' தனிப்பட்ட NOAA பதிவுகள் '+dailyRows.length+' நாட்களாக தொகுக்கப்பட்டுள்ளன. ஒவ்வொரு பட்டையும் அந்த நாளில் கிடைத்த மதிப்புகளின் சராசரியைக் காட்டுகிறது. தரச் சரிபார்ப்பு குறியீடு '+missingQc+'/'+ordered.length+' பதிவுகளில் இல்லை; எனவே இவை ஆரம்பநிலை பதிவுகள், சரிபார்க்கப்பட்ட நில அளவீடுகள் அல்ல. கடைசி பதிவு: '+latestDate+'.';
      else if(currentLanguage()==='hi')status.textContent=ordered.length+' NOAA रिकॉर्ड '+dailyRows.length+' दिनों के अनुसार समूहित किए गए हैं। हर बार उस दिन उपलब्ध मानों का औसत दिखाता है। '+missingQc+'/'+ordered.length+' रिकॉर्ड में गुणवत्ता जाँच फ़्लैग नहीं है; इसलिए इन्हें प्रारंभिक रिकॉर्ड मानें, सत्यापित ज़मीनी माप नहीं। नवीनतम रिकॉर्ड: '+latestDate+'.';
      else status.textContent=ordered.length+' individual NOAA reports have been grouped into '+dailyRows.length+' days. Each bar shows the average of the available reports for that date. Quality flags are missing on '+missingQc+'/'+ordered.length+' reports, so treat these as preliminary archived records, not verified live conditions. Latest archived report: '+latestDate+'.';
    }
    if(badge){
      badge.textContent=tr(missingQc===ordered.length?'PRELIMINARY · QC NOT PROVIDED':'PRELIMINARY · REVIEW QC');
      badge.classList.add('warn');
      badge.classList.remove('off');
      badge.title='Daily bars summarize raw archived reports. Source quality flags are not supplied for all records; these charts are not used for model scoring.';
    }
  }
    function numberFormat(value) { return Number(value||0).toLocaleString(languageLocale()); }

    function renderScienceReadiness(data) {
    const target = $('scienceReadinessMetrics');
    if (!target) return;
    const station = data?.station || {};
    const flood = data?.floodDataset || {};
    const comparison = data?.modelComparison || {};
    const number = value => Number(value || 0).toLocaleString(languageLocale());
    const metrics = [
      { label: 'NOAA STATION REPORTS', value: number(station.observationsStored), foot: 'Raw fixed-station reports archived' },
      { label: 'QC-ELIGIBLE REPORTS', value: number(station.qualityEligibleRows), foot: 'Rows allowed into numerical scoring' },
      { label: 'WEATHER VERIFICATION PAIRS', value: number(station.weatherVerificationMatches), foot: 'Exact-hour station / forecast matches' },
      { label: 'AIRPORT FORECAST VINTAGES', value: number(station.forecastVintageRows), foot: 'Hourly forecast records at station coordinates' },
      { label: 'DATED FLOOD EVENTS', value: number(flood.dateParseableEvents) + ' / ' + number(flood.totalEvents), foot: 'Inventory rows with readable event dates' },
      { label: 'GEOCODED FLOOD EVENTS', value: number(flood.geocodedEvents) + ' / ' + number(flood.totalEvents), foot: 'Events with usable latitude and longitude' },
      { label: 'MODEL COMPARISON SCORES', value: number(comparison.eventScores), foot: number(comparison.runs) + ' experiment runs recorded' }
    ];
    target.innerHTML = '<div class="metric-grid">' + metrics.map(item =>
      '<div class="metric-card"><div class="metric-label">' + escapeHTML(item.label) +
      '</div><div class="metric-value">' + escapeHTML(item.value) +
      '</div><div class="metric-foot">' + escapeHTML(item.foot) + '</div></div>'
    ).join('') + '</div>';
    renderNoaaRawReportCharts(station);

    const notes = [];
    if (Number(station.qualityEligibleRows || 0) === 0) {
      notes.push('The ' + number(station.observationsStored) +
        ' NOAA reports are archived with their original flags, but none currently passes the configured source-specific QC rule. No observation has been promoted into a numerical verification score.');
    } else {
      notes.push(number(station.qualityEligibleRows) +
        ' station reports currently contain at least one variable accepted by the configured source-specific QC rule. Check per-variable flags before interpreting aggregate performance.');
    }
    if (Number(flood.geocodedEvents || 0) === 0) {
      notes.push('The flood inventory contains ' + number(flood.dateParseableEvents) +
        ' date-parseable events, but no event rows have coordinates. A district / event spatial crosswalk is required before location-matched flood scoring.');
    }
    if (Number(comparison.runs || 0) === 0 || Number(comparison.eventScores || 0) === 0) {
      notes.push('Model A vs Model B remains NOT EVALUATED. No flood-model accuracy, detection, false-alarm or lead-time score is being displayed until both models are tested on the same independently labelled held-out events.');
    }
    notes.push('NOAA GHCNh is a delayed historical station archive, not a real-time warning feed. Weather-station forecast verification is separate from flood-event model validation.');
    const notice = $('scienceReadinessNotice');
    if (notice) notice.innerHTML = notes.map(note => '<p>' + escapeHTML(note) + '</p>').join('');
    const badge = $('scienceReadinessStatus') || $('stationNetworkStatus');
    if (badge) {
      badge.textContent = 'DATABASE STATUS LOADED';
      badge.classList.remove('off');
      badge.classList.add('warn');
      badge.title = 'Counts are read from the server-side science-readiness endpoint; they do not represent a completed Model A / Model B evaluation.';
    }
    const modelBadge = $('modelComparisonStatus');
    if (modelBadge) {
      modelBadge.textContent = Number(comparison.runs || 0) > 0 && Number(comparison.eventScores || 0) > 0
        ? 'REVIEW REQUIRED' : 'NOT EVALUATED';
      modelBadge.classList.add('warn');
      modelBadge.title = comparison.explanation || 'No model evaluation scores exist yet.';
    }
  }

  async function loadScienceReadiness() {
    const target = $('scienceReadinessMetrics');
    if (!target) return;
    const button = $('refreshScienceReadiness') || $('refreshStationNetwork');
    const badge = $('scienceReadinessStatus') || $('stationNetworkStatus');
    if (!state.supabase?.functions?.invoke) {
      state.scienceReadinessError = 'Supabase is not connected in this browser.';
      if (badge) { badge.textContent = 'NOT CONNECTED'; badge.classList.add('off'); }
      target.innerHTML = '<div class="info-strip warning-strip">Science readiness could not be loaded because Supabase is not connected.</div>';
      return;
    }
    state.scienceReadinessLoading = true;
    state.scienceReadinessError = null;
    if (button) { button.disabled = true; button.textContent = 'Checking…'; }
    if (badge) { badge.textContent = 'CHECKING DATABASE'; badge.classList.add('off'); badge.classList.remove('warn'); }
    target.innerHTML = '<div class="info-strip">Loading station, archive, flood-inventory and model-evaluation counts…</div>';
    try {
      const { data, error } = await state.supabase.functions.invoke('forecastra-noaa-ghcnh-station', {
        body: { action: 'status' }
      });
      if (error) {
        let detail = '';
        try {
          const response = error.context;
          if (response && typeof response.clone === 'function') {
            const payload = await response.clone().json();
            detail = payload?.error || payload?.message || '';
          }
        } catch (_) {}
        throw new Error(detail || error.message || 'Science-readiness request failed.');
      }
      if (data?.error) throw new Error(data.error);
      state.scienceReadiness = data;
      renderScienceReadiness(data);
    } catch (error) {
      state.scienceReadinessError = error?.message || 'Science readiness is unavailable.';
      if (badge) { badge.textContent = 'CHECK FAILED'; badge.classList.add('off'); }
      target.innerHTML = '<div class="info-strip warning-strip">Could not load scientific readiness counts: ' +
        escapeHTML(state.scienceReadinessError) + '</div>';
    } finally {
      state.scienceReadinessLoading = false;
      if (button) { button.disabled = false; button.textContent = '↻ Refresh evidence status'; }
    }
  }

  function validationNumber(value, digits = 2) {
    return value === null || value === undefined || !Number.isFinite(Number(value))
      ? 'Not available' : Number(value).toFixed(digits);
  }
  function renderForecastValidation(data) {
    const validation = data?.forecastValidation || {};
    const station = data?.station || {};
    const flood = data?.floodValidation || {};
    const totalMatches = Number(validation.totalMatchedForecastRows || 0);
    const groups = Array.isArray(validation.metricsByReferenceProvider) ? validation.metricsByReferenceProvider : [];
    const metrics = [
      { label: 'MATCHED WEATHER FORECAST ROWS', value: totalMatches.toLocaleString(languageLocale()), foot: 'Archived forecast vintages matched to station observations' },
      { label: 'INDEPENDENT OBSERVATION TIMES', value: Number(validation.uniqueReferenceObservations || 0).toLocaleString(languageLocale()), foot: 'Distinct timestamps, not forecast-vintage rows' },
      { label: 'QC-ELIGIBLE NOAA REPORTS', value: Number(station.qualityEligibleRows || 0).toLocaleString(languageLocale()), foot: 'Strict source-specific GHCNh acceptance only' },
      { label: 'GEOCODED FLOOD EVENTS', value: Number(flood.geocodedEvents || 0).toLocaleString(languageLocale()), foot: 'Of ' + Number(flood.inventoryEvents || 0).toLocaleString(languageLocale()) + ' imported event rows' }
    ];
    const metricCards = metrics.map(item =>
      '<div class="metric-card"><div class="metric-label">' + escapeHTML(item.label) +
      '</div><div class="metric-value">' + escapeHTML(item.value) +
      '</div><div class="metric-foot">' + escapeHTML(item.foot) + '</div></div>'
    ).join('');
    const metricsTarget = $('validationMetrics');
    if (metricsTarget) metricsTarget.innerHTML = '<div class="metric-grid">' + metricCards + '</div>';

    const status = $('validationStatus');
    if (status) {
      const checked = data.checkedAt ? new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(data.checkedAt)) : 'time unavailable';
      const latest = validation.latestVerifiedAt ? new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(validation.latestVerifiedAt)) : 'no completed match yet';
      status.textContent = 'Database check: ' + checked + ' · ' + totalMatches.toLocaleString(languageLocale()) +
        ' forecast-vintage matches from ' + Number(validation.uniqueReferenceObservations || 0).toLocaleString(languageLocale()) +
        ' distinct observation times · latest verification: ' + latest;
    }

    const weatherTarget = $('weatherValidationDetails');
    if (weatherTarget) {
      if (!groups.length) {
        weatherTarget.innerHTML = '<div class="info-strip warning-strip"><strong>No publishable weather-verification metrics yet.</strong><p>There are currently 0 matched forecast/observation rows. Forecast archives exist, but an archive alone is not verification. NOAA values remain excluded unless their source-specific quality checks pass.</p></div>';
      } else {
        weatherTarget.innerHTML = groups.map(group => {
          const detail = (label, value, unit) => {
            const n = Number(value?.samples || 0);
            if (!n) return '<div><strong>' + label + '</strong><span>No accepted matched samples</span></div>';
            return '<div><strong>' + label + '</strong><span>N=' + n.toLocaleString(languageLocale()) +
              ' · Bias ' + validationNumber(value.bias) + ' ' + unit +
              ' · MAE ' + validationNumber(value.mae) + ' ' + unit +
              ' · RMSE ' + validationNumber(value.rmse) + ' ' + unit + '</span></div>';
          };
          const leadSummary = (Array.isArray(group.byLeadHours) ? group.byLeadHours : []).map(lead => {
            const leadLabel = lead.leadHours === null || lead.leadHours === undefined ? 'Unknown lead' : '+' + Number(lead.leadHours) + ' h';
            const temp = Number(lead.temperature?.samples || 0) ? 'T MAE ' + validationNumber(lead.temperature.mae) + ' °C' : 'T unavailable';
            const wind = Number(lead.wind?.samples || 0) ? 'Wind MAE ' + validationNumber(lead.wind.mae) + ' km/h' : 'Wind unavailable';
            return leadLabel + ' · N=' + Number(lead.matchedForecastRows || 0) + ' · ' + temp + ' · ' + wind;
          }).join(' | ');
          return '<div class="intel-list"><div><strong>REFERENCE SOURCE</strong><span>' + escapeHTML(group.provider || 'Unknown') +
            ' · ' + Number(group.matchedForecastRows || 0).toLocaleString(languageLocale()) + ' forecast-vintage matches across ' +
            Number(group.uniqueReferenceObservations || 0).toLocaleString(languageLocale()) + ' observation times</span></div>' +
            detail('TEMPERATURE',group.temperature,'°C') +
            detail('PRECIPITATION',group.precipitation,'mm') +
            detail('WIND SPEED',group.wind,'km/h') +
            (leadSummary ? '<div><strong>LEAD-TIME BREAKDOWN</strong><span>' + escapeHTML(leadSummary) + '</span></div>' : '') +
            (group.qualityNote ? '<div><strong>QUALITY NOTE</strong><span>' + escapeHTML(group.qualityNote) + '</span></div>' : '') +
            '</div>';
        }).join('<div class="divider"></div>') +
          '<div class="info-strip warning-strip" style="margin-top:10px"><strong>Sample-size caution</strong><p>Forecast-vintage matches can reuse the same station observation time across several forecast runs. Treat the metrics as a small case study until many distinct observation times, seasons and weather conditions have been accumulated.</p></div>';
      }
    }

    const hazardTarget = $('hazardValidationDetails');
    if (hazardTarget) {
      const blockers = Array.isArray(flood.blockers) ? flood.blockers : [];
      const stateLabel = flood.status === 'records_exist_review_required' ? 'REVIEW REQUIRED' : 'NOT EVALUATED';
      hazardTarget.innerHTML =
        '<div class="intel-status-row"><span class="status-pill warn">' + stateLabel + '</span></div>' +
        '<div class="intel-list">' +
        '<div><strong>FLOOD INVENTORY EVENTS</strong><span>' + Number(flood.inventoryEvents || 0).toLocaleString(languageLocale()) + '</span></div>' +
        '<div><strong>DATE-PARSED EVENTS</strong><span>' + Number(flood.dateParseableEvents || 0).toLocaleString(languageLocale()) + '</span></div>' +
        '<div><strong>VERIFIED COORDINATE EVENTS</strong><span>' + Number(flood.geocodedEvents || 0).toLocaleString(languageLocale()) + '</span></div>' +
        '<div><strong>MODEL COMPARISON RUNS</strong><span>' + Number(flood.comparisonRuns || 0).toLocaleString(languageLocale()) + '</span></div>' +
        '<div><strong>EVENT-LEVEL SCORE ROWS</strong><span>' + Number(flood.eventScoreRows || 0).toLocaleString(languageLocale()) + '</span></div>' +
        '</div>' +
        '<div class="info-strip warning-strip" style="margin-top:10px"><strong>Why flood scores are unavailable</strong><ul>' +
        (blockers.length ? blockers : ['No complete independent event-evaluation dataset is available.']).map(item => '<li>' + escapeHTML(item) + '</li>').join('') +
        '</ul></div>';
    }

    const tableTarget = $('validationTables');
    if (tableTarget) {
      tableTarget.innerHTML = '<section class="content-card"><h3>HOW TO READ THESE RESULTS</h3>' +
        '<div class="intel-list">' +
        '<div><strong>Bias</strong><span>Average forecast error (forecast minus observed). Positive values indicate over-forecasting; negative values indicate under-forecasting.</span></div>' +
        '<div><strong>MAE</strong><span>Mean absolute error in the measurement unit. Lower is better for the matched sample.</span></div>' +
        '<div><strong>RMSE</strong><span>Root mean squared error; larger mistakes receive more weight. Lower is better for the matched sample.</span></div>' +
        '<div><strong>Flood precision / recall</strong><span>Not calculated. These require independent event labels and an agreed spatial/temporal matching rule.</span></div>' +
        '</div><p class="metric-foot" style="margin-top:10px">Metrics are descriptive of the available matched sample only. They are not a guarantee of future forecast skill and must not be interpreted as flood-warning accuracy.</p></section>';
    }
  }

  async function loadForecastValidation() {
    const status = $('validationStatus');
    const button = $('refreshValidation');
    if (!state.supabase?.functions?.invoke) {
      if (status) status.textContent = 'Supabase is not connected. Validation records cannot be checked.';
      return;
    }
    if (button) { button.disabled = true; button.textContent = 'Checking…'; }
    if (status) status.textContent = 'Loading matched forecast/observation records and flood-label readiness…';
    try {
      const { data, error } = await state.supabase.functions.invoke('forecastra-noaa-ghcnh-station', {
        body: { action: 'status' }
      });
      if (error) {
        let detail = '';
        try {
          const response = error.context;
          if (response && typeof response.clone === 'function') {
            const payload = await response.clone().json();
            detail = payload?.error || payload?.message || '';
          }
        } catch (_) {}
        throw new Error(detail || error.message || 'Validation status request failed.');
      }
      if (data?.error) throw new Error(data.error);
      renderForecastValidation(data);
    } catch (error) {
      if (status) status.textContent = 'Validation status could not be loaded: ' + (error?.message || 'unknown error');
      const weather = $('weatherValidationDetails');
      if (weather) weather.innerHTML = '<div class="info-strip warning-strip">No validation metrics are displayed because the evidence service did not respond.</div>';
    } finally {
      if (button) { button.disabled = false; button.textContent = '↻ Refresh validation'; }
    }
  }

  async function searchLocation(query) {
    const value=query.trim();if(!value)return;
    try{
      let loc;
      const coordinateMatch=value.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
      if(coordinateMatch){
        const lat=Number(coordinateMatch[1]),lon=Number(coordinateMatch[2]);
        if(Math.abs(lat)>90||Math.abs(lon)>180)throw new Error('Coordinates are outside valid latitude/longitude ranges.');
        loc={name:`${lat.toFixed(4)}°, ${lon.toFixed(4)}°`,lat,lon};
      }else{
        const result=await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(value)}&count=5&language=en&format=json`);
        const place=result.results?.[0];
        if(!place)throw new Error('Location not found. Try a city or coordinates.');
        loc={name:[place.name,place.admin1,place.country].filter(Boolean).join(', '),lat:place.latitude,lon:place.longitude};
      }
      if(!consumeFreeDailyLimit('locationSearches',FREE_DAILY_LIMITS.locationSearches,'location searches'))return;
      const updated=await refreshLocationData(true,loc);
      if(updated)statusToast(`Location changed to ${loc.name}`);
    }catch(error){statusToast(error.message,true);}
  }
  async function refreshLocationData(fly=false,targetLocation=null) {
    const previousLocation=state.location;
    if(targetLocation)state.location=targetLocation;
    try{
      await loadWeather();
      updateTopLocation();
      renderPage();
      if(state.viewer&&fly)flyGlobeToLocation();
      else if(state.viewer)addLocationMarker();
      return true;
    }catch(error){
      if(targetLocation){state.location=previousLocation;updateTopLocation();}
      state.weatherRefreshError=error?.message||'Weather refresh failed';
      statusToast(`Weather data could not be loaded: ${state.weatherRefreshError}`,true);
      renderPage();
      return false;
    }
  }
  function updateTopLocation() {
    $('topCoordinates').textContent = `${state.location.lat.toFixed(5)}°, ${state.location.lon.toFixed(5)}°`;
  }
  function syncSkyTheme() {
    const current = currentData(), daily = state.weather?.daily;
    const zone = state.weather?.timezone || 'Asia/Kolkata';
    const localParts = new Intl.DateTimeFormat('en-GB', { timeZone:zone, hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(new Date());
    const part = type => localParts.find(item => item.type === type)?.value || '00';
    const hour = Number(part('hour')), minute = Number(part('minute')), nowMinutes = hour * 60 + minute;
    const toMinutes = value => value && /^\d{2}:\d{2}$/.test(value.slice(11,16)) ? Number(value.slice(11,13))*60 + Number(value.slice(14,16)) : null;
    const solarDayIndex=Math.max(0,currentDailyIndex(daily));
    const sunrise = toMinutes(daily?.sunrise?.[solarDayIndex]), sunset = toMinutes(daily?.sunset?.[solarDayIndex]);
    let phase = hour >= 6 && hour < 17 ? 'day' : 'night';
    if (sunrise != null && sunset != null) {
      if (nowMinutes >= sunrise - 50 && nowMinutes < sunrise + 65) phase = 'dawn';
      else if (nowMinutes >= sunset - 70 && nowMinutes < sunset + 95) phase = 'dusk';
      else if (nowMinutes >= sunrise + 65 && nowMinutes < sunset - 70) phase = 'day';
      else phase = 'night';
    } else if (hour >= 17 && hour < 20) phase = 'dusk';
    else if (hour >= 5 && hour < 7) phase = 'dawn';
    const code = Number(current?.weather_code);
    const tone = [95,96,99].includes(code) ? 'storm' : [71,73,75,77,85,86].includes(code) ? 'snow' : [56,57].includes(code) ? 'sleet' : [51,53,55].includes(code) ? 'drizzle' : [61,63,65,66,67,80,81,82].includes(code) ? 'rain' : [45,48].includes(code) ? 'fog' : [2,3].includes(code) ? 'cloud' : 'clear';
    document.body.dataset.skyPhase = phase;
    document.body.dataset.skyWeather = tone;
    const clock = document.getElementById('skyLocalTime');
    if (clock) clock.textContent = new Intl.DateTimeFormat('en-GB', { timeZone:zone, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }).format(new Date());
    const date = document.getElementById('skyLocalDate');
    if (date) date.textContent = new Intl.DateTimeFormat(languageLocale(), { timeZone:zone, weekday:'long', day:'2-digit', month:'short' }).format(new Date()).toUpperCase();
    const label = document.getElementById('skyPhaseLabel');
    if (label) label.textContent = ({day:'DAYLIGHT',dawn:'SUNRISE',dusk:'SUNSET',night:'AFTER DARK'})[phase];
    const solarArc=document.querySelector('.sun-arc-progress');
    const solarMarker=document.querySelector('.sun-arc circle');
    if(solarArc&&solarMarker){
      try{
        const length=solarArc.getTotalLength();
        const progress=sunrise!=null&&sunset!=null&&sunset>sunrise
          ?Math.max(0,Math.min(1,(nowMinutes-sunrise)/(sunset-sunrise))):0.5;
        const point=solarArc.getPointAtLength(length*progress);
        solarArc.style.stroke='rgba(255,244,214,.92)';
        solarArc.style.strokeWidth='2.8';
        solarArc.style.strokeDasharray=length+' '+length;
        solarArc.style.strokeDashoffset=String(length*(1-progress));
        solarMarker.setAttribute('cx',String(point.x));
        solarMarker.setAttribute('cy',String(point.y));
        solarMarker.style.opacity=sunrise!=null&&sunset!=null?'1':'0.35';
      }catch(error){console.debug('Solar arc animation unavailable:',error?.message||error);}
    }
  }
  function clockTick() {
    const now = new Date();
    // Keep the header clock and the Weather-page centre clock on the same
    // selected-location timezone. The old header was UTC while the centre
    // clock was local time, which made them appear to disagree.
    const zone = selectedTimeZone();
    $('utcClock').textContent = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(now);
    $('utcDate').textContent = new Intl.DateTimeFormat(languageLocale(), {
      timeZone: zone, day: '2-digit', month: 'short', year: 'numeric'
    }).format(now) + ' · ' + zone;
    syncSkyTheme();
  }
  function destroyCharts() { Object.values(state.charts).forEach(chart => { try { chart.destroy(); } catch {} }); state.charts = {}; }
  function destroyGlobe() {
    if (state.globeHandler) { try { state.globeHandler.destroy(); } catch {} state.globeHandler = null; }
    if (state.viewer) { try { state.viewer.destroy(); } catch {} state.viewer = null; state.radarLayer = null; } state.radarRequestToken=(state.radarRequestToken||0)+1; state.globeOverlayLayers={}; state.globeLayerRequests={};
  }
  function createGlobe(containerId, large = false) {
    const element = $(containerId);
    if (!element || state.viewer) return;
    if (!window.Cesium) {
      element.innerHTML = '<div class="globe-fallback"><div class="fallback-earth"></div><span>3D globe library did not load · check your internet connection</span></div>';
      return;
    }
    try {
      const C = window.Cesium;
      if (state.config.cesiumToken) C.Ion.defaultAccessToken = state.config.cesiumToken;
      const options = {
        animation:false, timeline:false, geocoder:false, baseLayerPicker:false,
        homeButton:false, sceneModePicker:false, navigationHelpButton:false,
        fullscreenButton:false, infoBox:false, selectionIndicator:false,
        requestRenderMode:false, scene3DOnly:true,
        baseLayer:new C.ImageryLayer(new C.OpenStreetMapImageryProvider({ url:'https://tile.openstreetmap.org/' }))
      };
      state.viewer = new C.Viewer(element, options);
      const viewer = state.viewer;
      const fallbackLayer = viewer.imageryLayers.get(0);
      // Prefer satellite basemap imagery; keep the existing OSM layer if the imagery service is unavailable.
      if (C.ArcGisMapServerImageryProvider?.fromUrl) {
        C.ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer')
          .then(provider => {
            if (state.viewer !== viewer || viewer.isDestroyed()) return;
            if (fallbackLayer) viewer.imageryLayers.remove(fallbackLayer, true);
            viewer.imageryLayers.addImageryProvider(provider, 0);
            const foot = element.parentElement?.querySelector('.map-foot');
            if (foot) foot.textContent = 'SATELLITE IMAGERY · ESRI WORLD IMAGERY · CESIUMJS';
          })
          .catch(error => {
            console.info('Satellite basemap unavailable; keeping OpenStreetMap fallback.', error);
            const foot = element.parentElement?.querySelector('.map-foot');
            if (foot) foot.textContent = 'STREET MAP FALLBACK · OPENSTREETMAP · CESIUMJS';
          });
      }
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.showGroundAtmosphere = true;
      viewer.scene.skyAtmosphere.show = true;
      viewer.scene.backgroundColor = C.Color.BLACK;
      viewer.scene.globe.baseColor = C.Color.fromCssColorString('#071a24');
      viewer.camera.setView({ destination:C.Cartesian3.fromDegrees(state.location.lon, state.location.lat, large ? 14500000 : 9500000) });
      state.globeHandler = new C.ScreenSpaceEventHandler(viewer.canvas);
      state.globeHandler.setInputAction(event => {
        const point = viewer.camera.pickEllipsoid(event.position, viewer.scene.globe.ellipsoid);
        if (!point) return;
        const cartographic = C.Cartographic.fromCartesian(point);
        const lat = C.Math.toDegrees(cartographic.latitude), lon = C.Math.toDegrees(cartographic.longitude);
        selectGlobeLocation(lat,lon);
      }, C.ScreenSpaceEventType.LEFT_CLICK);
      addLocationMarker();
      Object.entries(state.globeLayerEnabled||{}).filter(([,enabled])=>enabled).forEach(([layerId])=>toggleGlobeLayer(layerId,true));
      if(state.page==='Cyclone Tracking')drawCycloneEntities();
    } catch (error) {
      console.error('Cesium could not initialise', error);
      const gl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (error) { console.warn('WebGL capability check failed', error); return false; } })();
      const reason = gl ? '3D globe could not start · try reloading the page' : '3D globe needs WebGL · turn on hardware acceleration in your browser settings';
      element.innerHTML = '<div class="globe-fallback"><div class="fallback-earth"></div><span>' + reason + '</span></div>';
    }
  }
  function addLocationMarker() {
    if (!state.viewer || !window.Cesium) return;
    const C = window.Cesium, viewer = state.viewer;
    if(state.locationMarkerEntity){try{viewer.entities.remove(state.locationMarkerEntity);}catch{}}
    state.locationMarkerEntity=viewer.entities.add({
      position:C.Cartesian3.fromDegrees(state.location.lon, state.location.lat),
      point:{ pixelSize:11, color:C.Color.fromCssColorString('#36d8f4'), outlineColor:C.Color.WHITE, outlineWidth:2 },
      label:{ text:state.location.name, font:'12px sans-serif', fillColor:C.Color.WHITE, outlineColor:C.Color.BLACK, outlineWidth:3, style:C.LabelStyle.FILL_AND_OUTLINE, pixelOffset:new C.Cartesian2(0,-20), showBackground:true, backgroundColor:C.Color.fromCssColorString('#091827').withAlpha(.85) }
    });
  }
  function haversineDistanceKm(lat1,lon1,lat2,lon2){
    const rad=value=>value*Math.PI/180, dLat=rad(lat2-lat1), dLon=rad(lon2-lon1);
    const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
  }
  async function selectGlobeLocation(lat,lon,accuracyMeters=null){
    state.locationAccuracyMeters=accuracyMeters==null?null:(Number.isFinite(Number(accuracyMeters))?Number(accuracyMeters):null);
    const isSavedHome=state.homeLocation&&waterloggingDistanceMeters({lat,lon},{lat:state.homeLocation.lat,lon:state.homeLocation.lon})<=80;
    state.location={name:isSavedHome?'Home · Valasaravakkam, Chennai':`Selected point ${lat.toFixed(5)}°, ${lon.toFixed(5)}°`,lat,lon};
    updateTopLocation();
    const query=$('locationQuery');if(query)query.value=`${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    addLocationMarker();
    if(state.viewer&&window.Cesium){
      state.viewer.camera.flyTo({destination:window.Cesium.Cartesian3.fromDegrees(lon,lat,12000),duration:1.4});
    }
    statusToast(`Selected ${lat.toFixed(5)}°, ${lon.toFixed(5)}° · neighbourhood-scale view`);
    const output=$('locationImpactContent');
    if(output)output.innerHTML='<div class="info-strip">Refreshing weather, nearby river observations, historical district evidence and cyclone-track proximity for this exact point…</div>';
    try{await loadWeather();}catch(error){console.warn('Selected-point weather refresh failed',error);}
    updateTopLocation();
    if(state.page==='Waterlogging & Stagnant Water'){
      runWaterloggingRainfallModel();
      await loadWaterloggingStreetLens(true);
      updateWaterloggingNative360Depth();
    }else{
      await loadSelectedLocationImpact();
    }
  }
  async function loadSelectedLocationImpact(){
    const output=$('locationImpactContent');
    if(!output)return;
    const lat=Number(state.location.lat),lon=Number(state.location.lon);
    const key=`${lat.toFixed(5)},${lon.toFixed(5)}`;
    const requestToken=(state.locationImpactRequestToken||0)+1;
    state.locationImpactRequestToken=requestToken;
    output.innerHTML='<div class="info-strip">Checking location context…</div>';
    let placeName='Selected coordinate',districtName='';
    try{
      const reverse=await getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
      placeName=reverse.locality||reverse.city||reverse.localityInfo?.administrative?.[0]?.name||placeName;
      districtName=reverse.city||reverse.locality||'';
      if(reverse.principalSubdivision)placeName+=' · '+reverse.principalSubdivision;
    }catch{placeName='Selected coordinate';}
    const daily=state.weather?.daily;
    const timezone=state.weather?.timezone||'UTC';
    const todayLocal=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const tomorrowDate=new Date(todayLocal+'T00:00:00Z');tomorrowDate.setUTCDate(tomorrowDate.getUTCDate()+1);
    const tomorrowKey=tomorrowDate.toISOString().slice(0,10);
    const tomorrowIndex=daily?.time?.findIndex(date=>date===tomorrowKey)??-1;
    const rainTomorrow=tomorrowIndex>=0?daily.precipitation_sum?.[tomorrowIndex]:null;
    const rainChance=tomorrowIndex>=0?daily.precipitation_probability_max?.[tomorrowIndex]:null;
    const windTomorrow=tomorrowIndex>=0?daily.wind_speed_10m_max?.[tomorrowIndex]:null;
    const latDelta=100/111.32,lonDelta=100/(111.32*Math.max(.15,Math.cos(lat*Math.PI/180)));
    let storms=[],rivers=[],floodArea=null,floodImpact=null,drainage=null;
    if(state.supabase){
      const tasks=[
        state.supabase.from('cyclone_track_points').select('sid,name,season,iso_time,latitude,longitude,wmo_wind_kt,basin,track_type').gte('latitude',lat-latDelta).lte('latitude',lat+latDelta).gte('longitude',lon-lonDelta).lte('longitude',lon+lonDelta).order('iso_time',{ascending:false}).limit(2000),
        state.supabase.from('river_water_levels_raw').select('station,river,district,latitude,longitude,observed_at_local,water_level_m,quality_review_flags').gte('latitude',lat-latDelta).lte('latitude',lat+latDelta).gte('longitude',lon-lonDelta).lte('longitude',lon+lonDelta).order('observed_at_local',{ascending:false}).limit(1000)
      ];
      if(districtName){
        tasks.push(state.supabase.from('district_flooded_area').select('Dist_Name,Percent_Flooded_Area,Parmanent_Water,Corrected_Percent_Flooded_Area,import_source').ilike('Dist_Name',districtName).limit(1));
        tasks.push(state.supabase.from('district_flood_impact').select('Dist_Name,Mean_Flood_Duration,Human_fatality,Human_injured,Population,import_source').ilike('Dist_Name',districtName).limit(1));
      }
      const results=await Promise.all(tasks);
      if(state.locationImpactRequestToken!==requestToken||key!==`${state.location.lat.toFixed(5)},${state.location.lon.toFixed(5)}`)return;
      const stormRows=results[0].error?[]:(results[0].data||[]);
      const stormMap=new Map();
      stormRows.forEach(row=>{
        const distance=haversineDistanceKm(lat,lon,Number(row.latitude),Number(row.longitude));
        if(distance>100)return;
        const rawWind=row.wmo_wind_kt;
        const parsedWind=rawWind===null||rawWind===undefined||rawWind===''?null:Number(rawWind);
        const windKt=Number.isFinite(parsedWind)?parsedWind:null;
        const current=stormMap.get(row.sid)||{...row,nearestKm:distance,maxWindKt:windKt};
        current.nearestKm=Math.min(current.nearestKm,distance);
        if(windKt!==null)current.maxWindKt=current.maxWindKt===null?windKt:Math.max(current.maxWindKt,windKt);
        if(String(row.iso_time)>String(current.iso_time))current.iso_time=row.iso_time;
        stormMap.set(row.sid,current);
      });
      storms=[...stormMap.values()].sort((a,b)=>a.nearestKm-b.nearestKm);
      const riverRows=results[1].error?[]:(results[1].data||[]);
      const riverMap=new Map();
      riverRows.forEach(row=>{
        const distance=haversineDistanceKm(lat,lon,Number(row.latitude),Number(row.longitude));
        if(distance>100)return;
        const key=row.station||'Unknown station';
        if(!riverMap.has(key))riverMap.set(key,{...row,distanceKm:distance});
      });
      rivers=[...riverMap.values()].sort((a,b)=>a.distanceKm-b.distanceKm);
      if(districtName&&results[2]&&!results[2].error)floodArea=results[2].data?.[0]||null;
      if(districtName&&results[3]&&!results[3].error)floodImpact=results[3].data?.[0]||null;
      try{
        const drainageResult=await state.supabase.functions.invoke('forecastra-drainage-context',{
          body:{lat,lon,radius_m:1000}
        });
        if(!drainageResult.error&&drainageResult.data?.ok)drainage=drainageResult.data.data;
        else console.warn('Selected-point drainage inventory unavailable',drainageResult.error||drainageResult.data?.error);
      }catch(error){console.warn('Selected-point drainage inventory unavailable',error);}
    }
    if(state.locationImpactRequestToken!==requestToken)return;
    const stormRows=storms.slice(0,6).map(storm=>`<tr><td>${escapeHTML(storm.name||'Unnamed storm')} · ${escapeHTML(storm.season)}</td><td>${num(storm.nearestKm,1)} km</td><td>${storm.maxWindKt===null?'No data':num(storm.maxWindKt*1.852,0)+' km/h'}</td><td>${escapeHTML(String(storm.basin||'—'))}</td></tr>`).join('');
    const riverRows=rivers.slice(0,5).map(row=>{
      const ageHours=row.observed_at_local?Math.max(0,(Date.now()-new Date(row.observed_at_local).getTime())/3600000):null;
      const freshness=ageHours===null?'time unknown':ageHours>48?'STALE':'latest stored';
      return `<tr><td>${escapeHTML(row.station||'—')} · ${escapeHTML(row.river||'')}</td><td>${num(row.distanceKm,1)} km</td><td>${num(row.water_level_m,2)} m</td><td>${escapeHTML(freshness)} · ${escapeHTML(row.observed_at_local||'—')}</td></tr>`;
    }).join('');
    const drainageRows=(drainage?.sample_features||[]).map(item=>`<tr><td>${escapeHTML(item.street||item.location||'Unnamed drain')}</td><td>${num(item.distance_m,0)} m</td><td>${escapeHTML(item.status||'—')}</td><td>${escapeHTML(item.water_flow||'Not recorded')}</td></tr>`).join('');
    const drainageMarkup=drainage?`<p><strong>${num(drainage.feature_count,0)} mapped drainage segments</strong> within 1 km · ${num(drainage.water_flow_yes,0)} source records say water flow “Yes” · ${num(drainage.obstacle_flagged,0)} obstacle flags · ${num(drainage.status_not_good,0)} status values not marked Good.</p><p class="metric-foot">Inventory attributes are not a live inspection; flow, blockage, capacity and maintenance status are not independently verified.</p>${drainageRows?`<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>NEARBY DRAIN</th><th>DISTANCE</th><th>RECORDED STATUS</th><th>FLOW ATTRIBUTE</th></tr></thead><tbody>${drainageRows}</tbody></table></div>`:''}`:'<p>Drainage inventory query unavailable for this point.</p>';
    const floodMarkup=floodArea?`<div class="metric-grid location-impact-metrics"><div class="metric-card"><div class="metric-label">DISTRICT FLOODED AREA</div><div class="metric-value">${num(floodArea.Corrected_Percent_Flooded_Area,2)}%</div><div class="metric-foot">Corrected district aggregate · not point-level</div></div><div class="metric-card"><div class="metric-label">PERMANENT WATER</div><div class="metric-value">${num(floodArea.Parmanent_Water,2)}%</div><div class="metric-foot">District aggregate in imported source</div></div><div class="metric-card"><div class="metric-label">MEAN FLOOD DURATION</div><div class="metric-value">${floodImpact?.Mean_Flood_Duration==null?'—':num(floodImpact.Mean_Flood_Duration,1)+' d'}</div><div class="metric-foot">District source summary · year coverage not supplied</div></div></div><p class="metric-foot">Source: IIT Delhi district aggregates. The imported records do not include a year-by-year event timeline or precise inundation boundary; these figures describe the district, not the selected coordinate.</p>`:'<p class="metric-foot">No matching district aggregate was returned for this selected place. The flood-inventory records are not geocoded, so they cannot be assigned to this exact point.</p>';
    output.innerHTML=`<div class="location-impact-head"><div><div class="metric-label">SELECTED LOCATION · 5-DECIMAL COORDINATE DISPLAY</div><h2>${escapeHTML(state.location.name)}</h2><p>${placeName}</p></div><span class="status-pill">${escapeHTML(key)}${state.locationAccuracyMeters==null?" · map point":" · GPS ±"+num(state.locationAccuracyMeters,0)+" m"}</span></div><div class="metric-grid location-impact-metrics"><div class="metric-card"><div class="metric-label">TOMORROW · RAINFALL</div><div class="metric-value">${rainTomorrow==null?'—':num(rainTomorrow,1)+' mm'}</div><div class="metric-foot">${escapeHTML(tomorrowKey)} · daily model forecast</div></div><div class="metric-card"><div class="metric-label">RAIN PROBABILITY</div><div class="metric-value">${rainChance==null?'—':num(rainChance,0)+'%'}</div><div class="metric-foot">Maximum daily forecast probability</div></div><div class="metric-card"><div class="metric-label">CYCLONE TRACKS ≤100 KM</div><div class="metric-value">${storms.length}</div><div class="metric-foot">Historical track proximity · not an impact verdict</div></div><div class="metric-card"><div class="metric-label">NEARBY RIVER STATIONS</div><div class="metric-value">${rivers.length}</div><div class="metric-foot">Within 100 km · freshness shown below</div></div><div class="metric-card"><div class="metric-label">ELEVATION</div><div class="metric-value">${state.elevation==null?'—':num(state.elevation,0)+' m'}</div><div class="metric-foot">Gridded terrain context</div></div></div><div class="two-col"><section class="content-card"><h3>HISTORICAL FLOOD EVIDENCE</h3>${floodMarkup}</section><section class="content-card"><h3>CYCLONE TRACK PROXIMITY</h3>${storms.length?`<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>STORM / SEASON</th><th>CLOSEST</th><th>MAX WIND</th><th>BASIN</th></tr></thead><tbody>${stormRows}</tbody></table></div>`:'<p>No stored track point was found within 100 km in the returned archive window, or the query was unavailable.</p>'}</section></div><section class="content-card" style="margin-top:12px"><h3>RIVER WATER-LEVEL OBSERVATIONS</h3>${rivers.length?`<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>STATION / RIVER</th><th>DISTANCE</th><th>LEVEL</th><th>FRESHNESS / TIME</th></tr></thead><tbody>${riverRows}</tbody></table></div>`:'<p>No station record was returned within 100 km. This does not mean there are no rivers or flood risks nearby.</p>'}</section><section class="content-card" style="margin-top:12px"><h3>STORM-WATER DRAINAGE INVENTORY · 1 KM</h3>${drainageMarkup}</section><div class="info-strip warning-strip" style="margin-top:12px"><strong>Waterlogging / stagnant-water assessment: NOT YET MODELLED.</strong> Tomorrow’s rainfall is a weather input, not a prediction that water will remain stagnant. A defensible estimate also needs high-resolution terrain and drainage capacity, soil infiltration, impervious land cover, and location-matched observed flood extent. No probability or depth is invented.</div>`;
  }
  function flyGlobeToLocation() {
    if (!state.viewer || !window.Cesium) return;
    state.viewer.camera.flyTo({ destination:window.Cesium.Cartesian3.fromDegrees(state.location.lon, state.location.lat, 28000), duration:1.4 });
    addLocationMarker();
  }
  const GLOBE_GIBS_WMS_URL='https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi';
  const GLOBE_OVERLAY_CATALOG={
    vegetation:{layer:'MODIS_Terra_NDVI_8Day',name:'MODIS Terra NDVI',format:'image/png',opacity:.68,maxZoom:9},
    evi:{layer:'MODIS_Terra_EVI_8Day',name:'MODIS Terra EVI',format:'image/png',opacity:.68,maxZoom:9},
    truecolor:{layer:'MODIS_Terra_CorrectedReflectance_TrueColor',name:'MODIS Terra true-colour reflectance',format:'image/jpeg',opacity:.82,maxZoom:9},
    lst:{layer:'MODIS_Terra_Land_Surface_Temp_Day',name:'MODIS Terra daytime land-surface temperature',format:'image/png',opacity:.65,maxZoom:9},
    cloud:{layer:'MODIS_Terra_Cloud_Top_Temp_Day',name:'MODIS Terra daytime cloud-top temperature',format:'image/png',opacity:.62,maxZoom:9},
    fires:{layer:'MODIS_Combined_Thermal_Anomalies_All',name:'MODIS thermal anomaly / fire detections',format:'image/png',opacity:.82,maxZoom:9}
  };
  function globeLayerStatus(message,isError=false){
    const node=$('globeLayerStatus');
    if(node){node.textContent=message;node.classList.toggle('is-error',Boolean(isError));}
  }
  function syncGlobeLayerPanel(){
    document.querySelectorAll('input[data-globe-layer]').forEach(input=>{
      input.checked=Boolean(state.globeLayerEnabled?.[input.dataset.globeLayer]);
    });
    const button=$('layersBtn'),panel=$('globeLayersPanel');
    if(button&&panel)button.setAttribute('aria-expanded',String(!panel.hidden));
  }
  async function toggleRainRadar(enabled){
    state.globeLayerEnabled=state.globeLayerEnabled||{};
    state.globeLayerEnabled.rain=Boolean(enabled);
    const requestToken=++state.radarRequestToken;
    const viewer=state.viewer;
    if(!enabled){
      if(state.radarLayer&&viewer){try{viewer.imageryLayers.remove(state.radarLayer,true);}catch{}}
      state.radarLayer=null;
      globeLayerStatus('Rain radar is off.');
      syncGlobeLayerPanel();
      return;
    }
    if(!viewer||!window.Cesium){
      state.globeLayerEnabled.rain=false;
      globeLayerStatus('Rain radar could not start because the 3D globe is not ready.',true);
      syncGlobeLayerPanel();
      return;
    }
    if(state.radarLayer){try{viewer.imageryLayers.remove(state.radarLayer,true);}catch{}state.radarLayer=null;}
    globeLayerStatus('Requesting the latest available past radar frame…');
    try{
      const maps=await getJSON('https://api.rainviewer.com/public/weather-maps.json');
      if(requestToken!==state.radarRequestToken||viewer!==state.viewer||!state.globeLayerEnabled.rain)return;
      const frame=maps?.radar?.past?.at(-1);
      if(!frame||!maps.host)throw new Error('No recent radar tile frame was returned.');
      const C=window.Cesium;
      const provider=new C.UrlTemplateImageryProvider({
        url:`${maps.host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`,
        maximumLevel:7,
        credit:'RainViewer · past radar frames'
      });
      state.radarLayer=viewer.imageryLayers.addImageryProvider(provider);
      state.radarLayer.alpha=.7;
      globeLayerStatus('Rain radar layer added · latest past frame '+new Date(Number(frame.time)*1000).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST.');
    }catch(error){
      if(requestToken!==state.radarRequestToken)return;
      state.globeLayerEnabled.rain=false;
      globeLayerStatus('Rain radar unavailable: '+(error?.message||String(error)),true);
      statusToast('Rain radar unavailable: '+(error?.message||String(error)),true);
    }finally{syncGlobeLayerPanel();}
  }
  function toggleGlobeWmsLayer(layerKey,enabled){
    state.globeLayerEnabled=state.globeLayerEnabled||{};
    state.globeOverlayLayers=state.globeOverlayLayers||{};
    state.globeLayerRequests=state.globeLayerRequests||{};
    const requestToken=(state.globeLayerRequests[layerKey]||0)+1;
    state.globeLayerRequests[layerKey]=requestToken;
    const viewer=state.viewer,definition=GLOBE_OVERLAY_CATALOG[layerKey];
    state.globeLayerEnabled[layerKey]=Boolean(enabled);
    const existing=state.globeOverlayLayers[layerKey];
    if(existing&&viewer){try{viewer.imageryLayers.remove(existing,true);}catch{}}
    delete state.globeOverlayLayers[layerKey];
    if(!enabled){
      globeLayerStatus((definition?.name||'Map layer')+' turned off.');
      syncGlobeLayerPanel();
      return;
    }
    if(!definition||!viewer||!window.Cesium){
      state.globeLayerEnabled[layerKey]=false;
      globeLayerStatus('This map layer could not start because the globe or its layer definition is unavailable.',true);
      syncGlobeLayerPanel();
      return;
    }
    try{
      const C=window.Cesium;
      const provider=new C.WebMapServiceImageryProvider({
        url:GLOBE_GIBS_WMS_URL,
        layers:definition.layer,
        parameters:{
          service:'WMS',
          version:'1.1.1',
          request:'GetMap',
          styles:'',
          format:definition.format,
          transparent:definition.format!=='image/jpeg',
          time:'default',
          srs:'EPSG:3857'
        },
        tilingScheme:new C.WebMercatorTilingScheme(),
        tileWidth:256,
        tileHeight:256,
        maximumLevel:definition.maxZoom,
        credit:'NASA EOSDIS Global Imagery Browse Services'
      });
      if(viewer!==state.viewer||state.globeLayerRequests[layerKey]!==requestToken||!state.globeLayerEnabled[layerKey])return;
      const imageryLayer=viewer.imageryLayers.addImageryProvider(provider);
      imageryLayer.alpha=definition.opacity;
      state.globeOverlayLayers[layerKey]=imageryLayer;
      // Adding a Cesium imagery layer does not prove NASA returned usable tiles.
      provider.errorEvent?.addEventListener(error=>{
        if(state.globeOverlayLayers[layerKey]!==imageryLayer||state.globeLayerRequests[layerKey]!==requestToken)return;
        globeLayerStatus(definition.name+' NASA tile request failed: '+String(error?.message||error).slice(0,180),true);
      });
      globeLayerStatus(definition.name+' overlay enabled · waiting for NASA imagery tiles. Blank areas may indicate no swath, masking or missing coverage.');
    }catch(error){
      state.globeLayerEnabled[layerKey]=false;
      globeLayerStatus(definition.name+' could not be added: '+(error?.message||String(error)),true);
    }finally{syncGlobeLayerPanel();}
  }
  function toggleGlobeLayer(layerId,enabled){
    if(layerId==='rain')return toggleRainRadar(enabled);
    return toggleGlobeWmsLayer(layerId,enabled);
  }
  function kpi(label, value, unit = '', foot = '', style = '') {
    return `<div class="kpi"><div class="kpi-label">${label}</div><div class="kpi-value ${style}">${value}<small>${unit}</small></div><div class="kpi-foot">${foot}</div></div>`;
  }
  function metric(label, value, unit, foot = '') {
    return `<div class="metric-card"><div class="metric-label">${label}</div><div class="metric-value">${value}<span style="font-size:12px;color:var(--muted);font-weight:500"> ${unit || ''}</span></div><div class="metric-foot">${foot}</div></div>`;
  }
  function panel(title, subtitle, body, extra = '') {
    return `<section class="panel ${extra}"><div class="panel-head"><div class="panel-title">${title}</div>${subtitle ? `<div class="panel-sub">${subtitle}</div>` : ''}</div>${body}</section>`;
  }
  function pageHeading(title, description, action = '') {
    return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div><div class="right">${action}</div></div>`;
  }
  function pageQualityNoticeMarkup() {
    const page=state.page;
    if(!['Flood Intelligence','Ocean & Tsunami','Thermal Satellite','Cyclone Tracking','Disaster Monitoring','Climate Analytics','Historical Explorer','Research AI','Research Projects','College Workspace','Data Laboratory','Notification','Reports','Forecast Validation Centre','Weather Radar','Ensemble Forecasting','Weather Station Network','Flood Inundation Mapping','Landslide Susceptibility Screening','River Intelligence','Multi-Hazard Interaction','Infrastructure Intelligence','Environmental Digital Twin','What-If Scenario Lab','Interactive Timeline','Scientific Reports'].includes(page))return '';
    const currentKey=state.location?`${state.location.lat.toFixed(4)},${state.location.lon.toFixed(4)}`:'';
    const weatherMatches=!!state.weather&&!!state.weatherLocationKey&&state.weatherLocationKey===currentKey;
    const timeLabel=value=>{
      if(!value)return 'Not recorded in this session';
      const date=new Date(value);
      return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(date)+' IST':'Timestamp unavailable';
    };
    const entries=[];
    let note='Use the source notes on this page for the exact variable, unit, date range and spatial coverage.';
    const add=(source,type,status='not verified',time=null)=>entries.push({source,type,status,time});
    const addWeather=()=>add('Open-Meteo Forecast API','Forecast-grid output · modelled values, not a ground-station observation',!state.weather?'not loaded':!weatherMatches?'coordinate mismatch':state.weatherRefreshError?'last successful data retained · latest refresh failed':'loaded for selected coordinate',state.weatherFetchedAt);
    if(['Overview','Global Intelligence','Weather','Rainfall'].includes(page)){
      addWeather();
      note='Forecast valid time and retrieval time are different. Weather-grid values describe the selected coordinate and are not direct station measurements.';
    }else if(page==='Flood Intelligence'){
      addWeather();
      add('Supabase river_water_levels_raw','Stored Tamil Nadu river-station water-level records · metres','query performed on page load');
      add('NDMA SACHET','Official CAP warning records · original issuer messages',state.indiaWarningMeta?.ok?(state.indiaWarningMeta.stale?'cached source snapshot · stale':'last retrieval succeeded'):state.indiaWarningMeta?.error?'latest feed check failed':'not yet checked',state.indiaWarningMeta?.fetchedAt||state.indiaWarningMeta?.checkedAt);
      note='The baseline index is a transparent heuristic, not a calibrated flood probability. River records can be delayed and are not a substitute for official local flood warnings.';
    }else if(page==='Ocean & Tsunami'){
      add('Open-Meteo Marine API','Gridded marine model output · waves, swell, currents and model sea level',state.ocean?'retrieved':state.oceanError?'unavailable':'not loaded',state.oceanFetchedAt);
      add('INCOIS','Official tsunami portal page/source check · not a location-specific all-clear',state.oceanOfficial?.tsunami?.status||'not verified',state.oceanOfficial?.checkedAt||null);
      add('USGS earthquake catalogue','Detected earthquake event records · not tsunami confirmation',state.oceanQuakesFetchedAt?'retrieved':'not verified',state.oceanQuakesFetchedAt);
      note='Modelled marine values, earthquake catalogues and station directories cannot confirm or rule out a tsunami. Follow current INCOIS bulletins and local authorities.';
    }else if(page==='Thermal Satellite'){
      add('NASA EOSDIS GIBS','Satellite browse imagery for selected product/date · not pixel-temperature analysis',state.thermalImageStatus||'map initialisation pending');
      add('Supabase modis_thermal_daily','Previously imported MODIS summary rows · separate from GIBS imagery','archive query shown in the lower panel');
      note='Map request time is not satellite overpass time. A coloured browse tile is not a calibrated pixel-temperature export; retain acquisition date, satellite, unit and QC flags.';
    }else if(page==='Cyclone Tracking'){
      const ok=(state.cycloneSources||[]).filter(item=>item.ok).length,total=(state.cycloneSources||[]).length;
      add('Cyclone source adapters','Mixture of official bulletins, global event records and historical best tracks',total?(state.cycloneOffline?'cached · last live refresh failed':ok+' of '+total+' source checks succeeded'):'not checked',state.cycloneFetchedAt);
      note='Observed positions, forecast positions, official bulletins, global event detections and historical best tracks are different evidence types. An event record is not automatically a government warning.';
    }else if(page==='Disaster Monitoring'){
      const ok=(state.hazardSources||[]).filter(item=>item.ok).length,total=(state.hazardSources||[]).length;
      add('GDACS / USGS event feeds','Global event detections · not equivalent to Indian government warnings',total?(state.hazardOffline?'cached · last live refresh failed':ok+' of '+total+' source checks succeeded'):'not checked',state.hazardFetchedAt);
      add('NDMA SACHET','India official CAP bulletins · participating agencies only',state.indiaWarningMeta?.ok?(state.indiaWarningMeta.stale?'cached feed · stale':'last retrieval succeeded'):state.indiaWarningMeta?.error?'latest feed check failed':'not yet checked',state.indiaWarningMeta?.fetchedAt||state.indiaWarningMeta?.checkedAt);
      note='Global event catalogues show detected events. Official warnings and protective instructions must be checked with the issuing Indian authority.';
    }else if(page==='Climate Analytics'){
      add('Climate data products','Long-term historical and gridded products; product-specific baselines and quality checks apply',historicalCatalogCache?.length?'catalogue returned source records':'catalogue not loaded');
      note='A climate trend requires a sufficiently long, quality-controlled record, a stated reference baseline and consistent spatial coverage. Forecasts and short-term weather anomalies are not climate trends.';
    }else if(page==='Historical Explorer'){
      add('FORECASTRA historical catalogue','Provider catalogue metadata and Supabase import counts',historicalCatalogCache?.length?historicalCatalogCache.length+' provider records loaded':'catalogue not loaded',historicalCatalogCheckedAt);
      note='A source registered in the catalogue is not proof that observations are downloaded. Reference images are not numerical time series; charts should use imported data with stated units, coverage and quality flags.';
    }else if(page==='Research AI'){
      add('Research AI evidence context','Selected-location forecast, relevant stored observations, CAP records and uploaded data','assembled for each question',state.weatherFetchedAt);
      note='The AI explains available evidence; it is not an independent sensor, warning authority or source of new measurements. Graphs are generated only when requested and only from a valid supplied series.';
    }else if(page==='Data Laboratory'){
      add('User-uploaded file','Values and column metadata from the uploaded file',state.dataset?'loaded':'no file loaded',state.dataset?.loadedAt||null);
      note='Units, instrument method, time zone and data quality can only be verified when the uploaded file supplies those metadata. A statistical pattern is not automatically a scientific explanation.';
    }else if(page==='Notification'){
      add('NDMA SACHET All-India CAP','Original official bulletins · limited to feed contents',state.indiaWarningMeta?.ok?(state.indiaWarningMeta.stale?'cached feed · stale':'last retrieval succeeded'):state.indiaWarningMeta?.error?'latest feed check failed':'not yet checked',state.indiaWarningMeta?.fetchedAt||state.indiaWarningMeta?.checkedAt);
      note='A missing, expired, delayed or unverified bulletin is not an all-clear. FORECASTRA relays original messages; the issuing authority remains responsible for instructions.';
    }else if(page==='Reports'){
      add('FORECASTRA report context','Only records available in the current page/session are included','generated on export',new Date().toISOString());
      note='An export is a snapshot, not a new observation. Keep source dates, retrieval times, units and missing-data limitations attached to each result.';
    }else return '';
    if(weatherMatches&&state.weatherRefreshError&&['Overview','Global Intelligence','Weather','Rainfall','Flood Intelligence','Research AI'].includes(page)){
      add('Latest weather refresh','Last successful weather values retained for the same selected coordinate','refresh failed · '+state.weatherRefreshError,state.weatherFetchedAt);
    }
    const rows=entries.map(item=>'<div class="data-quality-item"><span>'+escapeHTML(item.source)+'</span><strong>'+escapeHTML(item.status)+'</strong><small>'+escapeHTML(item.type)+(item.time?' · Retrieved/check time: '+escapeHTML(timeLabel(item.time)):' · Retrieval time not recorded here')+'</small></div>').join('');
    return '<details class="data-quality-panel" aria-label="Data provenance and quality"><summary class="data-quality-heading"><span>DATA SOURCES</span><strong>View source status & limitations ('+entries.length+')</strong></summary><div class="data-quality-grid">'+rows+'</div><p>'+escapeHTML(note)+'</p></details>';
  }

  function refreshPageQualityNotice() {
    const view=$('pageView'), current=view?.querySelector('.data-quality-panel'), markup=pageQualityNoticeMarkup();
    if(current&&markup) current.outerHTML=markup;
  }
  function refreshOfficialWarningNotice(){
    const current=document.querySelector('.official-warning-notice');
    if(current) current.outerHTML=officialWarningStatusNotice();
  }
  function currentOrDash(field) { return state.weather?.current?.[field] ?? '—'; }
  function globalIntelligencePage() {
    const weather=state.weather,current=weather?.current,daily=weather?.daily;
    const todayIndex=dailyForecastIndices(daily,7)[0]??0;
    const hazards=state.hazardRecords||[],cyclones=state.cycloneRecords||[];
    const earthquakes=hazards.filter(item=>/earthquake/i.test(String(item.hazard||item.title||''))).length;
    const activeOfficial=(state.officialAlerts||[]).filter(item=>item.status==='active').length;
    const recent=hazards.slice(0,8).map(item=>'<tr><td><strong>'+escapeHTML(item.title||'Global event')+'</strong><div class="cyclone-row-sub">'+escapeHTML(item.source||'Event feed')+' · '+escapeHTML(item.hazard||'Hazard event')+'</div></td><td>'+escapeHTML(item.severity||'Not specified')+'</td><td>'+escapeHTML(item.area||'Not supplied')+'</td><td>'+(item.issuedAt?escapeHTML(new Date(item.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not supplied')+'</td><td><a class="text-link" href="'+escapeHTML(item.url||'https://www.gdacs.org/')+'" target="_blank" rel="noopener noreferrer">Source ↗</a></td></tr>').join('')||'<tr><td colspan="5" class="empty-cell">Global event feeds are loading, or no records were returned for the selected period.</td></tr>';
    const localRow=current?'<tr><td>'+escapeHTML(state.location.name)+'</td><td>'+escapeHTML(weatherDescription(current.weather_code))+'</td><td>'+num(current.temperature_2m)+'</td><td>'+num(daily?.temperature_2m_min?.[todayIndex])+' / '+num(daily?.temperature_2m_max?.[todayIndex])+'</td><td>'+num(current.precipitation)+'</td><td>'+num(current.relative_humidity_2m,0)+'</td></tr>':'<tr><td colspan="6" class="empty-cell">Waiting for selected-location forecast data…</td></tr>';
    const sourceStatus=(state.hazardSources||[]).concat(state.cycloneSources||[]);
    const online=sourceStatus.filter(item=>item.ok).length;
    return pageHeading('Global Intelligence','Worldwide event monitoring with clearly separated selected-location weather evidence', '<button class="small-btn" id="refreshGlobal">↻ Refresh intelligence</button>')+
      '<div class="kpis">'+kpi('GLOBAL HAZARD EVENTS',hazards.length,'','GDACS / USGS · recent 30-day window','cyan')+kpi('TROPICAL SYSTEM RECORDS',cyclones.length,'','Cyclone source adapter · current mode')+kpi('EARTHQUAKE EVENTS',earthquakes,'','Detected catalogue events')+kpi('ACTIVE INDIA CAP BULLETINS',activeOfficial,'','NDMA SACHET · national feed')+'</div>'+
      '<div class="primary-grid"><section class="map-card"><div id="globalGlobe" class="map-canvas"></div><div class="map-overlay"><div class="globe-layer-menu"><button class="map-chip" type="button" id="layersBtn" aria-expanded="false" aria-controls="globeLayersPanel">▱ &nbsp;LAYERS ▾</button><section id="globeLayersPanel" class="globe-layer-panel" hidden><div class="globe-layer-panel-head"><strong>MAP LAYERS</strong><button type="button" id="closeGlobeLayers" aria-label="Close map layers">×</button></div><div class="globe-layer-group"><div class="globe-layer-group-title">WEATHER</div><label><input type="checkbox" data-globe-layer="rain"><span><strong>Rain radar</strong><small>RainViewer · latest past frame</small></span></label></div><div class="globe-layer-group"><div class="globe-layer-group-title">LAND & VEGETATION</div><label><input type="checkbox" data-globe-layer="vegetation"><span><strong>Vegetation · NDVI</strong><small>MODIS Terra · 8-day browse imagery</small></span></label><label><input type="checkbox" data-globe-layer="evi"><span><strong>Vegetation · EVI</strong><small>MODIS Terra · rolling 8-day browse imagery</small></span></label><label><input type="checkbox" data-globe-layer="truecolor"><span><strong>True-colour satellite imagery</strong><small>MODIS Terra · corrected reflectance</small></span></label></div><div class="globe-layer-group"><div class="globe-layer-group-title">THERMAL & HAZARD CONTEXT</div><label><input type="checkbox" data-globe-layer="lst"><span><strong>Land-surface temperature</strong><small>MODIS Terra · daytime · Kelvin colour scale</small></span></label><label><input type="checkbox" data-globe-layer="cloud"><span><strong>Cloud-top temperature</strong><small>MODIS Terra · daytime</small></span></label><label><input type="checkbox" data-globe-layer="fires"><span><strong>Thermal anomalies / fire detections</strong><small>MODIS combined browse layer</small></span></label></div><div id="globeLayerStatus" class="globe-layer-status" role="status" aria-live="polite">Select one or more layers. Each overlay can be switched off independently.</div></section></div></div><div class="map-overlay right"><button class="map-chip" id="openEarthBtn">⤢ &nbsp;Open 3D Earth</button></div><div class="map-foot">GLOBAL EVENT CONTEXT · SELECT A LOCATION FOR LOCAL FORECAST</div></section><div class="side-stack">'+
      panel('GLOBAL FEED STATUS',online+' / '+sourceStatus.length+' connected source checks','<div class="hazard-row"><span>Multi-hazard records</span><strong>'+hazards.length+'</strong></div><div class="hazard-row"><span>Cyclone records</span><strong>'+cyclones.length+'</strong></div><div class="hazard-row"><span>Last event refresh</span><strong>'+escapeHTML(state.hazardFetchedAt?new Date(state.hazardFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Not yet checked')+'</strong></div><div class="hazard-row"><span>Feed mode</span><strong>'+((state.hazardOffline||state.cycloneOffline)?'Cached / offline':'Live check')+'</strong></div>')+
      panel('SELECTED-LOCATION WEATHER','Not a global average','<div class="hazard-row"><span>Location</span><strong>'+escapeHTML(state.location.name)+'</strong></div><div class="hazard-row"><span>Current temperature</span><strong>'+num(current?.temperature_2m)+' °C</strong></div><div class="hazard-row"><span>Today rainfall forecast</span><strong>'+num(daily?.precipitation_sum?.[todayIndex])+' mm</strong></div><div class="hazard-row"><span>Wind</span><strong>'+num(current?.wind_speed_10m)+' km/h</strong></div>')+
      '</div></div>'+
      panel('RECENT GLOBAL EVENT REGISTER','Detected events · not equivalent to official local warnings','<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>EVENT / SOURCE</th><th>SEVERITY</th><th>AREA</th><th>ISSUED</th><th>DETAIL</th></tr></thead><tbody>'+recent+'</tbody></table></div>')+
      panel('LOCATION OBSERVATIONS','Open-Meteo forecast grid at the selected coordinate','<div class="station-table-wrap"><table class="station-table"><thead><tr><th>LOCATION</th><th>CONDITION</th><th>TEMP °C</th><th>MIN / MAX °C</th><th>RAIN MM</th><th>RH %</th></tr></thead><tbody>'+localRow+'</tbody></table></div><div class="data-note">The weather row is a modelled grid estimate for one selected coordinate. It is not a worldwide average or a station observation.</div>');
  }
  function weatherIconMarkup(code, size = 48) {
    const value = Number(code);
    const sun = '<circle cx="12" cy="12" r="4.1"/><path d="M12 1.8v2.4M12 19.8v2.4M4.8 4.8l1.7 1.7m11 11 1.7 1.7M1.8 12h2.4m15.6 0h2.4M4.8 19.2l1.7-1.7m11-11 1.7-1.7"/>';
    const cloud = '<path d="M6.7 18.2h10.1a4.2 4.2 0 0 0 .2-8.4 5.7 5.7 0 0 0-10.9 1.1 3.7 3.7 0 0 0 .6 7.3Z"/>';
    let shape;
    if (value === 0 || value === 1) shape = sun;
    else if (value === 2) shape = '<g><path d="M7.5 14.8a4 4 0 0 1 7.6-.9 3.6 3.6 0 0 1 1.2-.2"/><path d="M6.7 19h10.1a4.2 4.2 0 0 0 .2-8.4 5.7 5.7 0 0 0-10.9 1.1 3.7 3.7 0 0 0 .6 7.3Z"/><path d="M12 2v2m-7.1 1.1 1.4 1.4M2.5 12h2"/></g>';
    else if ([45,48].includes(value)) shape = '<path d="M4 9h16M2 13h16M5 17h14"/>';
    else if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(value)) shape = cloud + '<path d="m8 19-1 2m7-2-1 2m7-2-1 2"/>';
    else shape = cloud;
    return `<svg class="weather-symbol" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${escapeHTML(weatherDescription(value))}" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`;
  }

  function weatherInsightsMarkup(scope = 'weather') {
    const daily = state.weather?.daily || {};
    const horizon = scope === 'weather' && Number(state.settings?.forecastDays) === 14 ? 14 : 7;
    const indices = dailyForecastIndices(daily, horizon);
    const firstThree = indices.slice(0, 3);
    const readNumber = (series, index) => {
      const value = series?.[index];
      if (value === null || value === undefined || value === '') return null;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    };
    const dayLabel = index => {
      const value = daily.time?.[index];
      return value ? formatDateOnly(value, languageLocale(), { weekday: 'short', day: 'numeric', month: 'short' }) : tr('Date not supplied');
    };
    const firstThreeRain = firstThree.map(index => readNumber(daily.rain_sum ?? daily.precipitation_sum, index));
    const rainTotal = firstThree.length === 3 && firstThreeRain.every(value => value !== null)
      ? firstThreeRain.reduce((sum, value) => sum + value, 0) : null;
    const rainDays = indices.map(index => ({ index, value: readNumber(daily.rain_sum ?? daily.precipitation_sum, index) })).filter(item => item.value !== null);
    const wettest = rainDays.length ? rainDays.reduce((best, item) => item.value > best.value ? item : best) : null;
    const rainChances = firstThree.map(index => readNumber(daily.precipitation_probability_max, index)).filter(value => value !== null);
    const peakChance = rainChances.length ? Math.max(...rainChances) : null;
    const minimums = indices.map(index => readNumber(daily.temperature_2m_min, index)).filter(value => value !== null);
    const maximums = indices.map(index => readNumber(daily.temperature_2m_max, index)).filter(value => value !== null);
    const temperatureSpan = minimums.length && maximums.length
      ? `${num(Math.min(...minimums), 1)}° / ${num(Math.max(...maximums), 1)}°C`
      : tr('Not available');
    const cards = [
      { label:'RAINFALL · NEXT 3 DAYS', value:rainTotal===null?tr('Not available'):`${num(rainTotal,1)} mm`,
        detail:rainTotal===null?tr('Three-day forecast unavailable'):tr('Combined total · next 3 days') },
      { label:'WETTEST FORECAST DAY', value:wettest?`${num(wettest.value,1)} mm`:tr('Not available'),
        detail:wettest?`${dayLabel(wettest.index)} · ${tr('Highest daily total')}`:tr('Daily rainfall unavailable') },
      { label:'PEAK RAIN PROBABILITY', value:peakChance===null?tr('Not available'):`${num(peakChance,0)}%`,
        detail:tr('Highest chance · next 3 days') },
      { label:`${horizon}-DAY TEMPERATURE SPAN`, value:temperatureSpan,
        detail:tr('Lowest low to highest high') }
    ];
    const cardsMarkup=cards.map(card=>`<article class="weather-insight-card"><span>${escapeHTML(card.label)}</span><strong>${escapeHTML(card.value)}</strong><small>${escapeHTML(card.detail)}</small></article>`).join('');
    const heading=scope==='overview'?'LOCAL FORECAST INSIGHTS':scope==='rainfall'?'RAINFALL INSIGHTS':'WEATHER FORECAST INSIGHTS';
    return `<section class="content-card weather-insights-panel" aria-label="Weather forecast insights">
      <div class="weather-insights-heading"><div><span class="overview-eyebrow">FORECAST INTERPRETATION</span><h3>${heading}</h3></div><span class="overview-unit">MODEL-GRID SUMMARY</span></div>
      <div class="weather-insights-grid">${cardsMarkup}</div>
      <p class="weather-insights-note">${escapeHTML(tr('Forecast estimates for this location—not rain-gauge readings or official warnings.'))}</p>
    </section>`;
  }

  function welcomeOnboardingMarkup() {
    let dismissed = false;
    try { dismissed = localStorage.getItem('forecastraWelcomeDismissedV1') === 'true'; } catch (_) {}
    if (dismissed) return '';
    return [
      '<section class="welcome-onboarding" id="welcomeOnboarding" aria-labelledby="welcomeOnboardingTitle">',
      '<div class="welcome-onboarding-head"><div><span class="overview-eyebrow">A SIMPLE PLACE TO START</span><h2 id="welcomeOnboardingTitle">Welcome to FORECASTRA</h2><p>Explore weather and environmental risks around your selected location.</p></div><button class="welcome-dismiss" type="button" data-welcome-dismiss aria-label="Dismiss welcome">×</button></div>',
      '<div class="welcome-location-row"><div><strong>Use your current location</strong><span>If you skip this, FORECASTRA starts with Chennai, Tamil Nadu.</span></div><button class="secondary-btn" type="button" id="welcomeUseLocation">◎ &nbsp;Use my location</button></div>',
      '<div class="welcome-choice-heading">What would you like to explore?</div>',
      '<div class="welcome-choice-grid">',
      '<button class="welcome-choice" type="button" data-go="Weather"><span class="welcome-choice-icon">☼</span><span><strong>Check today\'s weather</strong><small>Forecasts and rainfall for your location.</small></span><span class="welcome-choice-arrow">→</span></button>',
      '<button class="welcome-choice" type="button" data-go="Waterlogging &amp; Stagnant Water"><span class="welcome-choice-icon">≈</span><span><strong>See flood and waterlogging risk</strong><small>Explore hazard information and waterlogging scenarios.</small></span><span class="welcome-choice-arrow">→</span></button>',
      '<button class="welcome-choice" type="button" data-go="Notification"><span class="welcome-choice-icon">♢</span><span><strong>Explore alerts near me</strong><small>Open available alerts and official warning links.</small></span><span class="welcome-choice-arrow">→</span></button>',
      '</div></section>'
    ].join('');
  }
  function overviewPage() {
    const current = currentData(), daily = state.weather?.daily, weather = state.weather;
    const code = current?.weather_code;
    const headline = ({0:'Clear skies',1:'Mostly sunny',2:'Partly cloudy',3:'Overcast',45:'Foggy conditions',48:'Foggy conditions',51:'Light drizzle',53:'Drizzle',55:'Dense drizzle',61:'Light rain',63:'Rain showers',65:'Heavy rain',71:'Light snow',73:'Snowfall',75:'Heavy snowfall',80:'Rain showers',81:'Rain showers',82:'Heavy showers',95:'Thunderstorms',96:'Thunderstorms',99:'Thunderstorms'})[code] || weatherDescription(code);
    const todayIndex = Math.max(0,currentDailyIndex(daily));
    const forecastIndices = dailyForecastIndices(daily,7);
    const dayLabel = date => date ? formatDateOnly(date,languageLocale(),{weekday:'long'}) : '—';
    const shortDay = date => date===isoDate() ? 'Today' : (date ? formatDateOnly(date,languageLocale(),{weekday:'short'}) : '—');
    const sunrise = daily?.sunrise?.[todayIndex] ? daily.sunrise[todayIndex].slice(11,16) : '—';
    const sunset = daily?.sunset?.[todayIndex] ? daily.sunset[todayIndex].slice(11,16) : '—';
    const forecast = forecastIndices.map(dataIndex=>{
      const date=daily.time[dataIndex];
      return `
      <article class="overview-day">
        <span class="overview-day-name">${shortDay(date)}</span>
        <div class="overview-day-icon">${weatherIconMarkup(daily.weather_code?.[dataIndex],30)}</div>
        <strong>${num(daily.temperature_2m_max?.[dataIndex],0)}°</strong>
        <span class="overview-day-low">${num(daily.temperature_2m_min?.[dataIndex],0)}°</span>
        <span class="overview-day-rain">${daily.precipitation_probability_max?.[dataIndex] == null ? '—' : Math.round(daily.precipitation_probability_max[dataIndex]) + '% rain'}</span>
      </article>`;
    }).join('') || '<div class="overview-no-data">Seven-day forecast is not available yet.</div>';
    const weatherStamp = current?.time ? current.time.replace('T',' ')+' · '+(weather?.timezone_abbreviation || weather?.timezone || 'local time') : 'Waiting for update';
    const retrievedAtLabel=state.weatherFetchedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(state.weatherFetchedAt))+' IST':'TIME NOT RECORDED';
    const retrievedAtFull=state.weatherFetchedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(state.weatherFetchedAt))+' IST':'Retrieval time not recorded';
    const freshnessLabel=state.weatherRefreshError?'LAST GOOD UPDATE · REFRESH FAILED':state.weatherCacheUsed?'SAVED FORECAST · CHECKING LIVE':'UPDATED '+retrievedAtLabel;
    const overviewFreshness='<span class="overview-live'+(state.weatherRefreshError||state.weatherCacheUsed?' is-stale':'')+'" title="Last successful retrieval: '+escapeHTML(retrievedAtFull)+(state.weatherRefreshError?' · latest refresh failed':state.weatherCacheUsed?' · cached forecast while live refresh runs':'')+'"><i></i> '+freshnessLabel+'</span>';
    const location = escapeHTML(state.location.name);
    const temp = num(current?.temperature_2m,0);
    const feels = num(current?.apparent_temperature,0);
    const wind = num(current?.wind_speed_10m,1);
    const humidity = num(current?.relative_humidity_2m,0);
    const rain = num(current?.precipitation,1);
    const pressure = num(current?.pressure_msl,0);
    return `
      <section class="weather-overview">
        <header class="overview-heading">
          <div><div class="overview-eyebrow">FORECASTRA / WEATHER INTELLIGENCE</div><h1>Weather overview</h1><p>Atmospheric conditions and the seven-day outlook for your selected location.</p></div>
          <div class="overview-heading-actions"><button class="secondary-btn" type="button" data-go="Global Intelligence">🌐 &nbsp;Global view</button><button class="secondary-btn" type="button" data-go="3D Earth">◎ &nbsp;3D Earth</button>${overviewFreshness}<button class="secondary-btn" id="refreshOverview">↻ &nbsp;Refresh</button></div>
        </header>
        <section class="weather-hero">
          <div class="sky-effects" aria-hidden="true"><span class="sky-rain"></span><span class="sky-fog"></span><span class="sky-stars"></span><span class="sky-clouds"></span><span class="sky-sunlight"></span></div>
          <div class="weather-hero-top">
            <div class="weather-place"><span class="weather-place-pin">⌖</span><div><strong>${location}</strong><span>${state.location.lat.toFixed(3)}° N / ${state.location.lon.toFixed(3)}° E</span></div></div>
            <div class="weather-source">OPEN-METEO · ${escapeHTML(weatherStamp)} LOCAL</div>
          </div>
          <div class="weather-hero-grid">
            <div class="sky-time-orb" aria-label="Live local time and sky phase">
              <span class="sky-orb-label" id="skyPhaseLabel">LOCAL TIME</span>
              <strong id="skyLocalTime">--:--</strong>
              <span class="sky-orb-date" id="skyLocalDate">LOCAL TIME</span>
            </div>
            <div class="weather-primary">
              <div class="weather-state-label">CURRENT CONDITIONS</div>
              <div class="weather-title-row">${weatherIconMarkup(code,54)}<div><h2>${escapeHTML(headline)}</h2><p>${escapeHTML(weatherDescription(code))} at the selected forecast grid point.</p></div></div>
              <div class="weather-temp-line"><strong>${temp}<sup>°</sup></strong><div class="weather-temp-meta"><span>Feels like ${feels}°C</span><span>Relative humidity ${humidity}%</span></div></div>
              <div class="weather-place-note">Selected location · ${state.location.lat.toFixed(4)}, ${state.location.lon.toFixed(4)}</div>
            </div>
            <div class="weather-side-panels">
              <section class="weather-glass-panel wind-panel">
                <div class="weather-panel-heading"><span>WIND STATUS</span><span class="weather-panel-icon">↗</span></div>
                <div class="wind-readout"><strong>${wind}</strong><span>km/h</span></div>
                <div class="overview-wind-chart"><canvas id="overviewWindChart" aria-label="Hourly wind speed trend"></canvas></div>
                <div class="weather-panel-foot"><span>10 m wind speed</span><span>Pressure ${pressure} hPa</span></div>
              </section>
              <section class="weather-glass-panel sun-panel">
                <div class="weather-panel-heading"><span>DAYLIGHT WINDOW</span><span class="weather-panel-icon">☼</span></div>
                <div class="sun-times"><div><span>SUNRISE</span><strong>${sunrise}</strong></div><div><span>SUNSET</span><strong>${sunset}</strong></div></div>
                <svg class="sun-arc" viewBox="0 0 320 96" role="img" aria-label="Sunrise to sunset arc"><path class="sun-arc-track" d="M18 82 Q160 -45 302 82"/><path class="sun-arc-horizon" d="M18 82H302"/><path class="sun-arc-progress" d="M18 82 Q160 -45 302 82"/><circle cx="160" cy="18" r="5"/></svg>
                <div class="weather-panel-foot"><span>Local solar times</span><span>${dayLabel(daily?.time?.[todayIndex])}</span></div>
              </section>
            </div>
          </div>
          <div class="weather-hero-bottom">
            <div><span>PRECIPITATION</span><strong>${rain}<small> mm</small></strong></div>
            <div><span>HUMIDITY</span><strong>${humidity}<small> %</small></strong></div>
            <div><span>WIND</span><strong>${wind}<small> km/h</small></strong></div>
            <div><span>TODAY'S HIGH / LOW</span><strong>${num(daily?.temperature_2m_max?.[todayIndex],0)}° <small>/ ${num(daily?.temperature_2m_min?.[todayIndex],0)}°</small></strong></div>
          </div>
        </section>
        ${welcomeOnboardingMarkup()}
        
       <section class="overview-forecast-section">
          <div class="overview-section-heading"><div><span class="overview-eyebrow">FORECAST OUTLOOK</span><h2>Next seven days</h2></div><button class="text-link-btn" data-go="Weather">Full forecast ↗</button></div>
          <div class="overview-forecast-grid">${forecast}</div>
        </section>
${weatherInsightsMarkup('overview')}
        <section class="overview-lower-grid">
          <div class="overview-data-card"><div class="overview-data-heading"><div><span class="overview-eyebrow">INTRADAY TREND</span><h2>Temperature movement</h2></div><span class="overview-unit">°C · HOURLY</span></div><div class="overview-temp-chart"><canvas id="overviewChart"></canvas></div></div>
          <div class="overview-data-card"><div class="overview-data-heading"><div><span class="overview-eyebrow">SEVEN-DAY RAINFALL</span><h2>Rainfall by forecast day</h2></div><span class="overview-unit">MM / DAY</span></div><div class="chart-box"><canvas id="overviewRain7Chart" aria-label="Seven day daily rainfall totals"></canvas></div><p class="metric-foot">A bar chart makes it easier to compare which forecast days may receive more rain.</p></div>
          <div class="overview-data-card overview-location-card"><span class="overview-eyebrow">SELECTED LOCATION</span><h2>${location}</h2><div class="overview-coordinate-row"><span>LATITUDE</span><strong>${state.location.lat.toFixed(4)}°</strong></div><div class="overview-coordinate-row"><span>LONGITUDE</span><strong>${state.location.lon.toFixed(4)}°</strong></div><div class="overview-coordinate-row"><span>ELEVATION</span><strong id="overviewElevationValue">${state.elevation == null ? 'Not available' : num(state.elevation,0)+' m'}</strong></div><div class="overview-location-actions"><button class="secondary-btn" data-go="3D Earth">Open 3D Earth</button><button class="secondary-btn" data-go="Research AI">Research AI</button></div></div>
        </section>
        <div class="overview-data-caption">Data source: Open-Meteo forecast grid · Times shown in the selected location's local time where supplied by the provider. Forecast-grid values are not official station observations.</div>
      </section>`;
  }
  function apiStatusCompact() {
    const items = [['Open-Meteo','Connected'],['AI routing',state.activeAIProvider==='groq'?'Groq active':state.activeAIProvider==='openrouter'?'OpenRouter fallback active':'Groq → OpenRouter automatic fallback'],['Supabase',state.config.supabaseUrl?'Configured':'Not configured']];
    return items.map(([name,status])=>`<div class="hazard-row"><span>${name}</span><strong>${status}</strong></div>`).join('');
  }
  function globePage() {
    return `${pageHeading('3D Earth','Interactive globe · click anywhere to retarget all environmental views',`<button class="small-btn" id="useMyLocation">◎ &nbsp;Use my location</button><button class="small-btn" id="flySelected">⌖ &nbsp;Zoom to selected point</button>`)}
      <section class="map-card map-large"><div id="earthGlobe" class="map-canvas"></div><div class="map-overlay"><div class="globe-layer-menu"><button class="map-chip" type="button" id="layersBtn" aria-expanded="false" aria-controls="globeLayersPanel">▱ &nbsp;LAYERS ▾</button><section id="globeLayersPanel" class="globe-layer-panel" hidden><div class="globe-layer-panel-head"><strong>MAP LAYERS</strong><button type="button" id="closeGlobeLayers" aria-label="Close map layers">×</button></div><div class="globe-layer-group"><div class="globe-layer-group-title">WEATHER</div><label><input type="checkbox" data-globe-layer="rain"><span><strong>Rain radar</strong><small>RainViewer · latest past frame</small></span></label></div><div class="globe-layer-group"><div class="globe-layer-group-title">LAND & VEGETATION</div><label><input type="checkbox" data-globe-layer="vegetation"><span><strong>Vegetation · NDVI</strong><small>MODIS Terra · 8-day browse imagery</small></span></label><label><input type="checkbox" data-globe-layer="evi"><span><strong>Vegetation · EVI</strong><small>MODIS Terra · rolling 8-day browse imagery</small></span></label><label><input type="checkbox" data-globe-layer="truecolor"><span><strong>True-colour satellite imagery</strong><small>MODIS Terra · corrected reflectance</small></span></label></div><div class="globe-layer-group"><div class="globe-layer-group-title">THERMAL & HAZARD CONTEXT</div><label><input type="checkbox" data-globe-layer="lst"><span><strong>Land-surface temperature</strong><small>MODIS Terra · daytime · Kelvin colour scale</small></span></label><label><input type="checkbox" data-globe-layer="cloud"><span><strong>Cloud-top temperature</strong><small>MODIS Terra · daytime</small></span></label><label><input type="checkbox" data-globe-layer="fires"><span><strong>Thermal anomalies / fire detections</strong><small>MODIS combined browse layer</small></span></label></div><div id="globeLayerStatus" class="globe-layer-status" role="status" aria-live="polite">Select one or more layers. Each overlay can be switched off independently.</div></section></div></div><div class="map-overlay right"><span class="map-chip">CESIUMJS · 3D GLOBE</span></div><div class="map-foot">SATELLITE BASEMAP LOADING · CLICK TO SELECT A LOCATION</div></section>
      <section class="content-card location-impact-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h2>LOCATION-BASED FLOOD & CYCLONE IMPACT INTELLIGENCE</h2><p>Click any point on the globe or search exact coordinates to inspect nearby evidence</p></div><span class="status-pill">POINT-SPECIFIC VIEW</span></div><div id="locationImpactContent"><div class="info-strip">Select a location on the globe to load its forecast, nearby cyclone tracks, river observations and available district flood evidence.</div></div></section>
      <div class="info-strip" style="margin-top:12px">The globe prefers Esri World Imagery satellite basemap tiles and retains OpenStreetMap as a fallback. Click a point to zoom to neighbourhood scale. Coordinate display precision is not the same as survey accuracy; imagery resolution limits point accuracy. Evidence distances, data dates and limitations are shown separately.</div>`;
  }
  const WATERLOGGING_CYCLONE_EVENTS = Object.freeze({
    michaung:{
      id:'michaung',label:'Cyclone Michaung · 5 Dec 2023',dateFrom:'2023-12-03',dateTo:'2023-12-08',mapDate:'5 Dec 2023',
      locations:['Chennai Road (ONGC colony)','Thiruvallur','Maduravoyal','Nerukundram','Arumbakkam','Aminjikarai','Choolaimedu','Vadapalani','Kodambakkam','Azeez Nagar','Ashok Nagar','West Mambalam','Egmore Railway Station','Royapettah','Airport','Velachery','Pammal Area','Kancheepuram','Pallikaranai'],
      depthSummary:'RMSI classifies its Chennai map as Low / Medium / High, but the available report does not assign a numeric depth to each named locality. NRSC mapped 874 hectares of inundated area for Chennai district on 7 Dec 2023; this is a district total, not a street measurement.',
      sourceNote:'RMSI proprietary flood-model map and NRSC rapid satellite mapping. NRSC describes its map as preliminary and not ground-verified.',
      sources:[{label:'RMSI Michaung Chennai flood map',url:'https://pieronline.rmsi.com/EventAdvisory/Advisories/RMSI_Cyclone_Michaung_Advisory.pdf#page=2'},{label:'NRSC / ISRO Michaung inundation report',url:'https://ndrf.nrsc.gov.in/documents/Disaster_Document/2023/TN/tncyclone50dsc07122023_0600hrs/tncyclone50dsc07122023_0600hrs_report.pdf'}]
    },
    nivar:{
      id:'nivar',label:'Cyclone Nivar · 26 Nov 2020',dateFrom:'2020-11-25',dateTo:'2020-11-28',mapDate:'26 Nov 2020',
      locations:['Parry','Gopalapuram','K.K. Nagar','Adyar','Tharamani','Madipakkam','Kancheepuram','Chitlapakkam'],
      depthSummary:'The RMSI Chennai map legend spans 0.01–1.20 m in four bands: 0.01–0.30, 0.30–0.60, 0.60–0.90 and 0.90–1.20 m. The report does not encode which exact band belongs to each named locality, so a point-specific depth is not inferred.',
      sourceNote:'RMSI proprietary India Flood Model based on observed rainfall on 26 Nov 2020; this is model output, not a street gauge measurement.',
      sources:[{label:'RMSI Nivar Chennai flood map',url:'https://pieronline.rmsi.com/EventAdvisory/Advisories/RMSI%20Bulletin_%20Cyclone%20Nivar%20Advisory.pdf#page=2'}]
    }
  });
  function waterloggingSelectedCycloneEvent(){return WATERLOGGING_CYCLONE_EVENTS[state.waterloggingCycloneEvent]||null;}
  function waterloggingRainfallModelMarkup(){
    return '<section class="content-card waterlogging-rain-model">'+
      '<div class="waterlogging-rain-model-heading"><div><span class="api-overline">RAINFALL → SURFACE WATER</span><h3>Rainfall water-rise simulator</h3><p>Estimate how water can build up during rainfall at the selected location.</p></div><span class="status-pill">WATER-BALANCE MODEL</span></div>'+
      '<div class="waterlogging-rain-controls">'+
      '<div class="waterlogging-rain-mode" role="group" aria-label="Rainfall source"><button type="button" class="waterlogging-rain-mode-btn '+(state.waterloggingRainMode==='forecast'?'active':'')+'" data-waterlogging-rain-mode="forecast" aria-pressed="'+(state.waterloggingRainMode==='forecast'?'true':'false')+'">Use local forecast</button><button type="button" class="waterlogging-rain-mode-btn '+(state.waterloggingRainMode==='custom'?'active':'')+'" data-waterlogging-rain-mode="custom" aria-pressed="'+(state.waterloggingRainMode==='custom'?'true':'false')+'">Custom rainfall</button></div>'+
      '<label>Duration<select id="waterloggingRainDuration">'+[1,2,3,4,6,8,12].map(hours=>'<option value="'+hours+'" '+(hours===Number(state.waterloggingRainDurationHours)?'selected':'')+'>'+hours+' hour'+(hours===1?'':'s')+'</option>').join('')+'</select></label>'+
      '<label id="waterloggingRainIntensityWrap" '+(state.waterloggingRainMode==='custom'?'':'hidden')+'>Rainfall intensity <span class="waterlogging-control-unit">mm / hour</span><input id="waterloggingRainIntensity" type="number" min="0" max="1000" step="0.1" value="'+num(state.waterloggingRainIntensityMmHr,1)+'" inputmode="decimal"></label>'+
      '<label>Surface type<select id="waterloggingRunoffSurface"><option value="0.90">Paved / concrete · high runoff</option><option value="0.65" selected>Mixed urban area</option><option value="0.25">Vegetated / permeable ground</option></select></label>'+
      '<label>Infiltration capacity<select id="waterloggingInfiltrationCapacity"><option value="0">Sealed · 0 mm/hour</option><option value="2">Low · 2 mm/hour</option><option value="5" selected>Moderate · 5 mm/hour</option><option value="15">High · 15 mm/hour</option></select></label>'+ 
      '<label>Drainage capacity<select id="waterloggingDrainageCapacity"><option value="1">Poor · 1 mm/hour</option><option value="5" selected>Typical · 5 mm/hour</option><option value="15">Good · 15 mm/hour</option></select></label>'+
      '<label>Water already on surface <span class="waterlogging-control-unit">mm at start</span><input id="waterloggingInitialDepth" type="number" min="0" max="5000" step="1" value="0" inputmode="decimal"></label></div>'+
      '<div class="waterlogging-rain-metrics">'+
      '<div><span>INFILTRATED</span><strong id="waterloggingInfiltrationTotal">—</strong><small>Estimated soil intake · mm</small></div>'+
      '<div><span>RAINFALL TOTAL</span><strong id="waterloggingRainfallTotal">—</strong><small id="waterloggingRainfallSource">Waiting for local forecast…</small></div>'+
      '<div><span>RUNOFF GENERATED</span><strong id="waterloggingRunoffTotal">—</strong><small>Rainfall × surface runoff factor</small></div>'+
      '<div><span>DRAINED IN PERIOD</span><strong id="waterloggingDrainageTotal">—</strong><small>Selected drainage capacity</small></div>'+
      '<div class="waterlogging-rain-result"><span>ESTIMATED STANDING WATER</span><strong id="waterloggingPondedDepth">—</strong><small>After selected duration · water-equivalent depth</small></div></div>'+
      '<section class="waterlogging-ai-depth-panel" aria-labelledby="waterloggingAIDepthTitle">'+
      '<div class="waterlogging-ai-depth-heading"><div><span class="api-overline">FORECASTRA DEPTH MODEL · RESEARCH AI</span><h4 id="waterloggingAIDepthTitle">AI water-level depth insight</h4><p>Depth values recalculate automatically from the selected forecast or custom rainfall scenario. Research AI explains the result and its evidence limits.</p></div><button type="button" class="secondary-btn" id="runWaterloggingAIAnalysis">Explain with AI</button></div>'+
      '<div class="waterlogging-ai-depth-summary">'+
      '<div class="waterlogging-ai-depth-primary"><span>SELECTED SCENARIO · FINAL DEPTH</span><strong id="waterloggingAIDepthValue">—</strong><small>Water-equivalent depth after the selected duration</small></div>'+
      '<div><span>DRAINAGE SENSITIVITY ENVELOPE</span><strong id="waterloggingAIDepthRange">—</strong><small>Illustrative 1–15 mm/hour drainage comparison</small></div>'+
      '<div><span>PEAK MODELLED LEVEL</span><strong id="waterloggingAIPeakDepth">—</strong><small>Highest hourly water-equivalent depth</small></div></div>'+
      '<div class="waterlogging-ai-depth-scenarios">'+
      '<div><span>RESTRICTED DRAINAGE · 1 mm/h</span><strong id="waterloggingDepthRestricted">—</strong></div>'+
      '<div><span>SELECTED DRAINAGE</span><strong id="waterloggingDepthSelected">—</strong></div>'+
      '<div><span>IMPROVED DRAINAGE · 15 mm/h</span><strong id="waterloggingDepthImproved">—</strong></div></div>'+
      '<div id="waterloggingAIResult" class="waterlogging-ai-result" role="status" aria-live="polite">Depth values calculate automatically from the selected forecast or custom rainfall scenario. Choose Explain with AI for a plain-language interpretation of these modelled values.</div>'+
      '<p class="waterlogging-ai-depth-footnote">The sensitivity envelope is not a statistical confidence interval. Actual street depth needs local road levels, drain condition/capacity, upstream inflow and field measurements. This estimate is not an observed water-level reading.</p></section>'+
      '<div class="waterlogging-hydrograph-wrap"><div class="waterlogging-hydrograph-heading"><strong>WATER LEVEL BY HOUR</strong><span id="waterloggingHydrographCaption">Cumulative modelled ponding</span></div><canvas id="waterloggingHydrograph" role="img" aria-label="Estimated standing water depth by hour"></canvas></div>'+
      '<p id="waterloggingRainfallModelStatus" class="waterlogging-rain-model-status" role="status" aria-live="polite">Loading hourly rainfall for the selected location…</p>'+
      '<p class="waterlogging-rain-model-note">Scenario water balance: rainfall is split into infiltration (limited by the selected hourly soil-intake capacity) and surface runoff; estimated drainage is then removed each hour. The displayed depth is a uniform water-equivalent scenario, not measured street depth. It excludes upstream catchment inflow, slope routing, drain-network hydraulics, blocked inlets, spatial ponding and observed initial water. Coefficients are assumptions until calibrated against local field measurements. Do not use for safety decisions.</p></section>';
  }
  function drawWaterloggingHydrograph(result){
    const canvas=$('waterloggingHydrograph');if(!canvas||!result)return;
    const rect=canvas.getBoundingClientRect(),width=Math.max(280,Math.floor(rect.width||520)),height=150,dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
    const values=[result.initialWaterDepthMm,...result.hourly.map(row=>row.waterDepthMm)];
    const maxValue=Math.max(10,...values)*1.15,left=42,right=12,top=12,bottom=28,plotW=width-left-right,plotH=height-top-bottom;
    ctx.clearRect(0,0,width,height);ctx.font='10px IBM Plex Mono, monospace';ctx.fillStyle='rgba(151,174,195,.85)';ctx.strokeStyle='rgba(129,157,180,.22)';
    for(let i=0;i<=3;i++){const value=maxValue*i/3,y=top+plotH-(plotH*i/3);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(width-right,y);ctx.stroke();ctx.fillText(value.toFixed(value<10?1:0),4,y+3);}
    const points=values.map((value,index)=>({x:left+plotW*(index/Math.max(1,values.length-1)),y:top+plotH-(Math.max(0,value)/maxValue)*plotH}));
    ctx.beginPath();points.forEach((point,index)=>index?ctx.lineTo(point.x,point.y):ctx.moveTo(point.x,point.y));ctx.strokeStyle='#32c6df';ctx.lineWidth=2.5;ctx.stroke();
    ctx.lineTo(points[points.length-1].x,top+plotH);ctx.lineTo(points[0].x,top+plotH);ctx.closePath();ctx.fillStyle='rgba(50,198,223,.12)';ctx.fill();
    ctx.fillStyle='rgba(151,174,195,.9)';ctx.textAlign='center';ctx.fillText('Start',points[0].x,height-8);
    result.hourly.forEach(row=>ctx.fillText('H'+row.hour,points[row.hour].x,height-8));ctx.textAlign='left';
  }
  function syncWaterloggingRainModeUI(){
    document.querySelectorAll('[data-waterlogging-rain-mode]').forEach(button=>{
      const active=button.dataset.waterloggingRainMode===state.waterloggingRainMode;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    const custom=$('waterloggingRainIntensityWrap');
    if(custom)custom.hidden=state.waterloggingRainMode!=='custom';
  }
  function setWaterloggingRainMode(mode){
    state.waterloggingRainMode=mode==='custom'?'custom':'forecast';
    state.waterloggingRainModeFallback=false;
    syncWaterloggingRainModeUI();
    runWaterloggingRainfallModel();
  }
  function waterloggingDepthDisplay(valueMm){
    const value=Math.max(0,Number(valueMm)||0);
    return num(value,1)+' mm · '+num(value/10,2)+' cm';
  }
  function updateWaterloggingAIDepthPanel(result,settings=null){
    const set=(id,value)=>{const node=$(id);if(node)node.textContent=value;};
    const output=$('waterloggingAIResult'),button=$('runWaterloggingAIAnalysis');
    if(!result){
      state.waterloggingDepthAnalysis=null;
      ['waterloggingAIDepthValue','waterloggingAIDepthRange','waterloggingAIPeakDepth','waterloggingDepthRestricted','waterloggingDepthSelected','waterloggingDepthImproved'].forEach(id=>set(id,'—'));
      if(output)output.textContent='A complete rainfall window is required before a water-level estimate can be calculated.';
      if(button)button.disabled=true;
      return;
    }
    const model=window.FORECASTRA_WATER_MODEL;
    const config=settings||{
      runoffCoefficient:state.waterloggingRunoffCoefficient,
      infiltrationCapacityMmPerHour:state.waterloggingInfiltrationCapacityMmPerHour,
      drainageCapacityMmPerHour:state.waterloggingDrainageCapacityMmPerHour,
      initialWaterDepthMm:state.waterloggingInitialWaterDepthMm||0
    };
    const rainfallByHourMm=result.hourly.map(row=>row.rainfallMm);
    const scenario=drainageCapacityMmPerHour=>model.simulateRainfallWaterLevel({
      rainfallByHourMm,durationHours:result.durationHours,
      runoffCoefficient:config.runoffCoefficient,
      infiltrationCapacityMmPerHour:config.infiltrationCapacityMmPerHour,
      drainageCapacityMmPerHour,
      initialWaterDepthMm:config.initialWaterDepthMm
    });
    const restricted=scenario(1),selected=scenario(config.drainageCapacityMmPerHour),improved=scenario(15);
    const scenarioDepths=[restricted.finalWaterDepthMm,selected.finalWaterDepthMm,improved.finalWaterDepthMm];
    const minimum=Math.min(...scenarioDepths),maximum=Math.max(...scenarioDepths);
    const peak=Math.max(config.initialWaterDepthMm,...result.hourly.map(row=>row.waterDepthMm));
    set('waterloggingAIDepthValue',waterloggingDepthDisplay(result.finalWaterDepthMm));
    set('waterloggingAIDepthRange',num(minimum,1)+'–'+num(maximum,1)+' mm');
    set('waterloggingAIPeakDepth',waterloggingDepthDisplay(peak));
    set('waterloggingDepthRestricted',waterloggingDepthDisplay(restricted.finalWaterDepthMm));
    set('waterloggingDepthSelected',waterloggingDepthDisplay(selected.finalWaterDepthMm));
    set('waterloggingDepthImproved',waterloggingDepthDisplay(improved.finalWaterDepthMm));
    state.waterloggingDepthAnalysis={
      locationLabel:state.location?.name||'Selected map point',
      rainfallSource:state.waterloggingRainMode==='custom'?'User-entered rainfall scenario':'Open-Meteo hourly forecast',
      durationHours:result.durationHours,
      rainfallByHourMm,
      rainfallTotalMm:result.rainfallTotalMm,
      infiltrationTotalMm:result.infiltrationTotalMm,
      runoffGeneratedMm:result.runoffGeneratedMm,
      drainageRemovedMm:result.drainageRemovedMm,
      initialWaterDepthMm:config.initialWaterDepthMm,
      selectedFinalWaterEquivalentDepthMm:result.finalWaterDepthMm,
      selectedPeakHourlyWaterEquivalentDepthMm:peak,
      assumptions:{runoffCoefficient:config.runoffCoefficient,infiltrationCapacityMmPerHour:config.infiltrationCapacityMmPerHour,selectedDrainageCapacityMmPerHour:config.drainageCapacityMmPerHour},
      drainageSensitivity:[
        {case:'restricted drainage',drainageCapacityMmPerHour:1,finalDepthMm:restricted.finalWaterDepthMm},
        {case:'selected drainage',drainageCapacityMmPerHour:config.drainageCapacityMmPerHour,finalDepthMm:selected.finalWaterDepthMm},
        {case:'improved drainage',drainageCapacityMmPerHour:15,finalDepthMm:improved.finalWaterDepthMm}
      ],
      dataLimits:['No street-level water sensor reading supplied','No verified drain-network capacity or blockage data supplied','No upstream catchment or street cross-section routing in this calculation','No local field calibration supplied']
    };
    if(output)output.textContent='Inputs updated. The depth and drainage scenarios are recalculated; run Explain with AI for an interpretation of these exact values.';
    if(button)button.disabled=false;
  }
  async function runWaterloggingAIAnalysis(){
    const output=$('waterloggingAIResult'),button=$('runWaterloggingAIAnalysis');
    const analysis=state.waterloggingDepthAnalysis;
    if(!analysis||state.waterloggingAIAnalysisBusy){
      if(output&&!analysis)output.textContent='Calculate a complete rainfall scenario first.';
      return;
    }
    state.waterloggingAIAnalysisBusy=true;if(button)button.disabled=true;
    if(output)output.textContent='FORECASTRA Research AI is interpreting the calculated water-level scenarios…';
    const question='Explain the supplied FORECASTRA water-level depth estimate in clear everyday language. The deterministic model has already calculated the numeric depths: do not recalculate, change, round differently, or invent any numeric result. Explain how the supplied hourly rainfall, runoff, infiltration, starting water and drainage lead to the selected final depth. Compare the restricted, selected and improved drainage cases. State that these are uniform water-equivalent scenario depths, not measured depth on this road or at every point. If the selected result is zero, explain only that the selected assumptions drain the modelled runoff during the period; this does not prove that real-world waterlogging cannot occur. Do not invent drain condition, upstream inflow, street geometry, local water readings or flood probability. Mention the missing evidence supplied in dataLimits. Keep the answer concise (about 90–140 words) and use the selected response language.';
    try{
      const data=await getJSON('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        question,context:analysis,history:[],language:currentLanguage(),responseDepth:'standard',requestType:'research_ai'
      })});
      const answer=String(data?.answer||'The AI service returned no explanation.');
      if(output)output.textContent=answer;
      if(button)button.textContent='Refresh AI explanation';
    }catch(error){
      if(output)output.textContent='AI explanation unavailable: '+String(error?.message||error)+'. The calculated depth and drainage scenarios above remain available.';
    }finally{
      state.waterloggingAIAnalysisBusy=false;
      if(button)button.disabled=!state.waterloggingDepthAnalysis;
    }
  }
  function runWaterloggingRainfallModel(){
    const duration=Math.max(1,Math.min(12,Number($('waterloggingRainDuration')?.value||state.waterloggingRainDurationHours||4)));
    state.waterloggingRainDurationHours=duration;
    let rainfallByHourMm=[],sourceLabel='',fallbackNotice='';
    if(state.waterloggingRainMode!=='custom'){
      const hourly=state.weather?.hourly||{};
      const series=Array.isArray(hourly.precipitation)?hourly.precipitation:(Array.isArray(hourly.rain)?hourly.rain:[]);
      const start=currentHourlyIndex(state.weather);
      const forecastWindow=series.slice(start,start+duration).map(value=>value==null?NaN:Number(value));
      if(forecastWindow.length===duration&&forecastWindow.every(value=>Number.isFinite(value)&&value>=0)){
        rainfallByHourMm=forecastWindow;
        sourceLabel='Open-Meteo hourly precipitation forecast · model-grid estimate';
        state.waterloggingRainModeFallback=false;
      }else{
        // Keep the depth panel useful when the live forecast has not loaded or
        // does not cover the complete selected window. This is an explicitly
        // labelled, editable scenario—not a substitute for observed rainfall.
        state.waterloggingRainMode='custom';
        state.waterloggingRainModeFallback=true;
        const rawRate=Number(state.waterloggingRainIntensityMmHr);
        const rate=Math.max(0,Math.min(300,Number.isFinite(rawRate)?rawRate:0.7));
        state.waterloggingRainIntensityMmHr=rate;
        rainfallByHourMm=Array.from({length:duration},()=>rate);
        sourceLabel='Illustrative custom rainfall fallback · '+num(rate,1)+' mm/hour × '+duration+' hours';
        fallbackNotice='A complete hourly forecast window is unavailable. FORECASTRA is showing the editable custom-rainfall scenario below; it is not live or observed rainfall.';
        syncWaterloggingRainModeUI();
        const intensityInput=$('waterloggingRainIntensity');
        if(intensityInput)intensityInput.value=String(rate);
      }
    }else{
      const rawRate=Number($('waterloggingRainIntensity')?.value??state.waterloggingRainIntensityMmHr??0.7);
      const rate=Math.max(0,Math.min(300,Number.isFinite(rawRate)?rawRate:0.7));
      state.waterloggingRainIntensityMmHr=rate;
      rainfallByHourMm=Array.from({length:duration},()=>rate);
      sourceLabel=(state.waterloggingRainModeFallback?'Illustrative custom rainfall fallback':'Custom scenario')+' · '+num(rate,1)+' mm/hour × '+duration+' hours';
    }
    const runoffCoefficient=Number($('waterloggingRunoffSurface')?.value??state.waterloggingRunoffCoefficient??0.65);
    const infiltrationCapacityMmPerHour=Number($('waterloggingInfiltrationCapacity')?.value??state.waterloggingInfiltrationCapacityMmPerHour??5);
    const drainageCapacityMmPerHour=Number($('waterloggingDrainageCapacity')?.value??state.waterloggingDrainageCapacityMmPerHour??5);
    state.waterloggingRunoffCoefficient=runoffCoefficient;state.waterloggingInfiltrationCapacityMmPerHour=infiltrationCapacityMmPerHour;state.waterloggingDrainageCapacityMmPerHour=drainageCapacityMmPerHour;
    try{
      const model=window.FORECASTRA_WATER_MODEL;
      if(!model?.simulateRainfallWaterLevel)throw new Error('The rainfall water-balance model did not load. Refresh the page and try again.');
      const initialWaterDepthMm=Math.max(0,Math.min(5000,Number($('waterloggingInitialDepth')?.value??state.waterloggingInitialWaterDepthMm??0)));
      state.waterloggingInitialWaterDepthMm=initialWaterDepthMm;
      const result=model.simulateRainfallWaterLevel({rainfallByHourMm,durationHours:duration,runoffCoefficient,infiltrationCapacityMmPerHour,drainageCapacityMmPerHour,initialWaterDepthMm});
      state.waterloggingWaterModelResult=result;state.waterloggingPondedDepthMm=result.finalWaterDepthMm;
      const set=(id,value)=>{const node=$(id);if(node)node.textContent=value;};
      set('waterloggingRainfallTotal',num(result.rainfallTotalMm,1)+' mm');
      set('waterloggingInfiltrationTotal',num(result.infiltrationTotalMm,1)+' mm');
      set('waterloggingRunoffTotal',num(result.runoffGeneratedMm,1)+' mm');
      set('waterloggingDrainageTotal',num(result.drainageRemovedMm,1)+' mm');
      set('waterloggingPondedDepth',num(result.finalWaterDepthMm,1)+' mm · '+num(result.finalWaterDepthMm/10,2)+' cm');
      set('waterloggingRainfallSource',sourceLabel);
      set('waterloggingHydrographCaption',duration+'-hour scenario · mm');
      set('waterloggingRainfallModelStatus',fallbackNotice
        ?fallbackNotice+' '+sourceLabel+'.'
        :state.waterloggingRainMode==='custom'
          ?sourceLabel+' = '+num(result.rainfallTotalMm,1)+' mm total rainfall. This is a user-defined scenario, not a rain-gauge measurement.'
          :sourceLabel+' for '+state.location.name+'. Hourly precipitation is a forecast, not a rain-gauge measurement.');
      drawWaterloggingHydrograph(result);
      updateWaterloggingAIDepthPanel(result,{runoffCoefficient,infiltrationCapacityMmPerHour,drainageCapacityMmPerHour,initialWaterDepthMm});
      updateWaterloggingFloodSimulation();
      return result;
    }catch(error){
      state.waterloggingWaterModelResult=null;state.waterloggingPondedDepthMm=0;updateWaterloggingAIDepthPanel(null);
      const status=$('waterloggingRainfallModelStatus');if(status)status.textContent=error.message||'The water-level scenario could not be calculated.';
      updateWaterloggingFloodSimulation();return null;
    }
  }
  async function updateWaterloggingCycloneEvidence(){
    const panel=$('waterloggingCycloneEvidence');if(!panel)return;
    const requestToken=(state.waterloggingCycloneEvidenceRequestToken||0)+1;
    state.waterloggingCycloneEvidenceRequestToken=requestToken;
    const event=waterloggingSelectedCycloneEvent();
    if(!event){panel.innerHTML='<strong>NO HISTORICAL EVENT FILTER</strong><p>Latest available street imagery is selected. Choose Michaung or Nivar to compare it with a published Chennai flood map.</p>';return;}
    panel.innerHTML='<strong>'+escapeHTML(event.label)+'</strong><p>Matching the selected coordinates to the source report locality list…</p>';
    let reverse=null;
    try{reverse=await getJSON('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+encodeURIComponent(state.location.lat)+'&longitude='+encodeURIComponent(state.location.lon)+'&localityLanguage=en');}
    catch(error){console.warn('Historical cyclone locality lookup unavailable',error);}
    if(state.waterloggingCycloneEvidenceRequestToken!==requestToken)return;
    const info=reverse?.localityInfo||{};
    const nameParts=[reverse?.locality,reverse?.city,reverse?.principalSubdivision,
      ...(Array.isArray(info.administrative)?info.administrative.map(x=>x?.name):[]),
      ...(Array.isArray(info.informative)?info.informative.map(x=>x?.name):[])
    ].filter(Boolean).map(value=>String(value).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
    const matched=event.locations.find(place=>{
      const needle=place.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
      return nameParts.some(part=>part===needle||part.includes(needle)||(needle.includes(part)&&part.length>4));
    });
    const localName=reverse?.locality||reverse?.city||'Selected coordinates';
    const locationMarkup=matched
      ?'<p class="flood-evidence-match"><strong>Locality match:</strong> '+escapeHTML(matched)+' appears in the affected-place list. This is a report-map locality match, not a measured depth for this exact street.</p>'
      :'<p class="flood-evidence-no-match"><strong>Locality match:</strong> '+escapeHTML(localName)+' could not be matched to a named marker in the report. The Chennai-wide map is context only; no street-level impact is inferred.</p>';
    const links=event.sources.map(source=>'<a href="'+escapeHTML(source.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(source.label)+'</a>').join(' · ');
    panel.innerHTML='<div class="flood-evidence-title"><strong>'+escapeHTML(event.label)+'</strong><span>Published map date: '+escapeHTML(event.mapDate)+'</span></div>'+
      locationMarkup+'<p>'+escapeHTML(event.depthSummary)+'</p>'+
      '<p class="flood-evidence-disclaimer">'+escapeHTML(event.sourceNote)+' The slider below controls an illustrative reconstruction, not an observed historical street depth.</p>'+
      '<div class="flood-evidence-places"><strong>Places marked in the source map</strong><span>'+event.locations.map(place=>escapeHTML(place)).join(' · ')+'</span></div>'+
      '<div class="flood-evidence-sources">Sources: '+links+'</div>';
  }
  function updateWaterloggingFloodSimulation(){
    updateWaterloggingNative360Depth();
  }
  function waterloggingPage(){
    const lat=Number(state.location.lat),lon=Number(state.location.lon),coords=lat.toFixed(5)+','+lon.toFixed(5);
    return pageHeading('Explore Your Area','Add a captured 360° street photo and estimate how rainfall can build up surface water over time.',''+(state.homeLocation?'<button class="small-btn" id="useWaterloggingHome">⌂ &nbsp;Home</button>':'')+'<button class="small-btn" id="useWaterloggingMyLocation">◎ &nbsp;Use my location</button><button class="small-btn" id="refreshWaterloggingStreetMap">↻ &nbsp;Refresh area</button>')+
      '<section class="content-card waterlogging-lens-card" style="margin-top:12px">'+
      '<div class="waterlogging-lens-heading"><div><span class="api-overline">CURRENT AREA</span><h2 id="waterloggingSelectedArea">'+escapeHTML(state.location.name)+'</h2><p>Street-level panorama search · only verified 360° captures are displayed.</p></div><span class="status-pill">'+escapeHTML(coords)+'</span></div>'+
      '<div class="intel-toolbar waterlogging-map-toolbar"><span class="waterlogging-toolbar-label">VIEW</span><button type="button" class="waterlogging-map-view-btn" data-waterlogging-view="street">Map</button><button type="button" class="waterlogging-map-view-btn" data-waterlogging-view="satellite">Satellite</button><button type="button" class="waterlogging-map-view-btn active" data-waterlogging-view="360">360° Street View</button><span class="waterlogging-toolbar-label">REGION</span><button type="button" class="small-btn" data-waterlogging-region="tn">Tamil Nadu</button><button type="button" class="small-btn" data-waterlogging-region="india">India</button></div>'+
      '<div id="waterloggingStreetMap" class="intel-map intel-map-tall waterlogging-street-map" hidden></div>'+
      waterloggingRainfallModelMarkup()+
      '<section id="waterloggingNative360Panel" class="waterlogging-native360-panel">'+
      '<div class="waterlogging-native360-toolbar"><div><span class="api-overline">FORECASTRA · REAL STREET 360°</span><strong id="waterloggingNative360ModeLabel">SEARCHING FOR PUBLIC 360° CAPTURES</strong></div>'+
      '<div class="waterlogging-native360-actions"><button type="button" class="small-btn" id="waterloggingNative360FindOnline">Find public 360°</button><button type="button" class="small-btn" id="waterloggingNative360GoogleMaps">Open coverage map</button><button type="button" class="small-btn '+(state.waterloggingVisualWaterEnabled===false?'':'active')+'" id="waterloggingWaterOverlayToggle" aria-pressed="'+(state.waterloggingVisualWaterEnabled!==false?'true':'false')+'">Water overlay · '+(state.waterloggingVisualWaterEnabled===false?'OFF':'ON')+'</button><button type="button" class="small-btn" id="waterloggingNative360Upload">Add 360° photo</button><button type="button" class="small-btn" id="waterloggingNative360Reset">Reset view</button><button type="button" class="small-btn" id="waterloggingNative360Auto">Auto rotate</button><button type="button" class="small-btn" id="waterloggingNative360Fullscreen">Fullscreen</button><button type="button" class="small-btn" id="waterloggingNative360Remove">Remove photo</button></div></div>'+
      '<div class="waterlogging-360-capture-picker"><label for="waterlogging360CaptureSelect">AVAILABLE VERIFIED 360° CAPTURES</label><select id="waterlogging360CaptureSelect" hidden aria-label="Choose a verified 360 degree panorama"></select></div>'+
      '<input id="waterloggingNative360File" type="file" accept="image/jpeg,image/png,image/webp" hidden>'+
      '<div id="waterloggingNative360Stage" class="waterlogging-native360-stage"><canvas id="waterloggingNative360Canvas" aria-label="Native interactive 360-degree street panorama" tabindex="0"></canvas><div id="waterloggingMapillaryViewer" class="waterlogging-mapillary-viewer" hidden aria-label="Mapillary interactive street panorama"></div><div id="waterloggingPanoramaxCaptureFrameWrap" class="waterlogging-panoramax-capture-frame-wrap" hidden><iframe id="waterloggingPanoramaxCaptureFrame" title="Panoramax verified 360 degree street panorama" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><iframe id="waterloggingHomeStreetViewFrame" class="waterlogging-home-streetview-frame" title="Saved Home Google Maps Street View 360-degree panorama" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade" hidden></iframe><div id="waterloggingNative360WaterOverlay" class="waterlogging-native360-water-overlay" aria-hidden="true" hidden><span class="waterlogging-native360-water-caption" data-native-water-overlay-depth>AI WATER VISUAL · MODEL ESTIMATE</span><div class="waterlogging-human-depth-guide" aria-label="Approximate adult human height comparison"><div class="waterlogging-human-guide-head"><strong>HUMAN-SCALE GUIDE</strong><span id="waterloggingHumanDepthValue">—</span></div><div class="waterlogging-human-guide-body"><div class="waterlogging-human-silhouette" aria-hidden="true"><i></i><b></b><em></em></div><div class="waterlogging-human-ruler"><span class="human-tick human-head">170 cm · head</span><span class="human-tick human-chest">120 cm · chest</span><span class="human-tick human-waist">90 cm · waist</span><span class="human-tick human-knee">45 cm · knee</span><span class="human-tick human-ankle">5 cm · ankle</span><div class="human-water-fill" id="waterloggingHumanDepthFill"></div><div class="human-water-marker" id="waterloggingHumanDepthMarker"></div></div></div><strong class="waterlogging-human-guide-level" id="waterloggingHumanDepthLevel">Waiting for model estimate</strong><small>Approximate adult reference · comparison only, not a person or street measurement.</small></div></div><div id="waterloggingNative360Empty" class="waterlogging-native360-empty"><strong>No verified 360° street panorama loaded</strong><span>FORECASTRA searches Mapillary, KartaView and Panoramax public catalogues and displays only verified full-sphere 360° captures. Ordinary photos and synthetic 3D reconstructions are never substituted. Open Google Maps 360° to check its street-view coverage, or add a real 2:1 equirectangular capture.</span><div class="waterlogging-native360-empty-actions"><button type="button" class="primary-btn" id="waterloggingNative360EmptyFind">Find public 360°</button><button type="button" class="small-btn" id="waterloggingNative360EmptyGoogle">Open Google Maps 360°</button><button type="button" class="small-btn" id="waterloggingNative360EmptyUpload">Choose panorama</button></div></div><div class="waterlogging-native360-water-badge" id="waterloggingNative360WaterBadge"><strong>ESTIMATED SURFACE WATER</strong><span data-native-water-depth>—</span><small data-native-water-label>Calculated water-equivalent depth · model estimate, not a street measurement</small></div><div class="waterlogging-native360-hint">DRAG TO LOOK AROUND · SCROLL TO ZOOM</div></div>'+
      '<div id="waterloggingNative360Source" class="waterlogging-native360-source" hidden></div>'+
      '<div id="waterloggingNative360Status" class="waterlogging-native360-status" role="status" aria-live="polite">Searching public street-imagery providers for an actual 360° capture.</div>'+
      '<p class="waterlogging-native360-note">360° coverage is contributor-dependent across India. FORECASTRA searches public Mapillary and KartaView captures around the selected location and displays only verified full-sphere panoramas; ordinary photos and synthetic scenes are never presented as real street view. If no capture is available nearby, no panorama is shown. Street imagery is visual context only: it does not measure current waterlogging, stagnant-water depth, road passability or live conditions. The blue layer is a screen-projected illustration of the modelled water-equivalent depth; it is not aligned to road pixels and does not show observed inundation.</p>'+
      '</section>'+
      '<div id="waterloggingMapStatus" class="info-strip" role="status" aria-live="polite">Native 360° viewer ready. Search public captures for the selected coordinates.</div>'+
      '<section class="waterlogging-capture-explorer content-card" aria-label="360 degree capture explorer">'+
      '<div class="waterlogging-capture-explorer-head"><div><span class="api-overline">PUBLIC STREET IMAGERY CATALOGUE</span><h3>360° Capture Explorer</h3><p>Search verified captures within 5 km, or browse the nationwide Panoramax 360° map.</p></div><div class="waterlogging-capture-explorer-actions"><button type="button" class="small-btn" id="waterloggingCaptureSearch">↻ &nbsp;Search this area</button><button type="button" class="primary-btn" id="waterloggingCaptureIndia">India-wide 360° map</button></div></div>'+
      '<div id="waterloggingCaptureInventoryStatus" class="waterlogging-capture-inventory-status" role="status" aria-live="polite">Ready to search Mapillary, KartaView and Panoramax around '+escapeHTML(state.location.name)+'.</div>'+
      '<div id="waterloggingCaptureProviderStats" class="waterlogging-capture-provider-stats"></div>'+
      '<div id="waterloggingCaptureInventoryList" class="waterlogging-capture-inventory-list"><p class="metric-foot">Run a search to list verified panoramas and their distances from this location.</p></div>'+
      '<div id="waterloggingIndiaCoveragePanel" class="waterlogging-india-coverage-panel" hidden><div class="waterlogging-india-coverage-heading"><div><strong>INDIA · PANORAMAX FEDERATED 360° CATALOGUE</strong><p>Only equirectangular 360° imagery is shown. Pan and zoom across India to select available captures.</p></div><button type="button" class="small-btn" id="waterloggingCloseIndiaCoverage">Close map</button></div><iframe id="waterloggingIndiaPanoramaxFrame" title="Panoramax India-wide 360 degree capture map" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="waterlogging-provider-links"><a id="waterloggingMapillaryIndiaLink" target="_blank" rel="noopener noreferrer">Mapillary · India 360° map</a><a href="https://kartaview.org/" target="_blank" rel="noopener noreferrer">KartaView · capture map</a><a id="waterloggingGoogleIndiaLink" target="_blank" rel="noopener noreferrer">Google Street View · selected area</a><a id="waterloggingAppleIndiaLink" target="_blank" rel="noopener noreferrer">Apple Maps · selected area</a></div><p class="waterlogging-india-coverage-note">Each provider has its own coverage. Panoramax uses its public federated catalogue; Mapillary and KartaView open their live maps. A missing capture means no matching public imagery was returned for that place.</p></div>'+
      '</section>'+
      '</section>'+
      '</section>';
  }
    function setWaterloggingMapRegion(region){
    const map=state.waterloggingStreetMap;
    const regions={tn:{name:'Tamil Nadu',center:[11.1271,78.6569],zoom:7},india:{name:'India',center:[22.9734,78.6569],zoom:5}};
    const preset=regions[region];if(!preset)return;
    if(map)map.flyTo(preset.center,preset.zoom,{duration:.8});
    waterloggingMapStatus('Map moved to '+preset.name+'. Select a point, then add a local 360° photo for that camera position.');
  }
  function waterloggingMapStatus(message,isError=false){
    const node=$('waterloggingMapStatus');
    if(node){node.textContent=message;node.classList.toggle('is-error',Boolean(isError));}
  }
  function waterloggingDistanceMeters(a,b){
    const rad=value=>value*Math.PI/180;
    const dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);
    const q=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
    return 6371000*2*Math.atan2(Math.sqrt(q),Math.sqrt(Math.max(0,1-q)));
  }
  function waterloggingRoadMidpoint(geometry){
    if(!Array.isArray(geometry)||geometry.length<2)return null;
    const point=geometry[Math.floor(geometry.length/2)];
    return point&&Number.isFinite(Number(point.lat))&&Number.isFinite(Number(point.lon))
      ?{lat:Number(point.lat),lon:Number(point.lon)}:null;
  }
  function waterloggingTerrainStyle(band){
    if(band==='low')return {color:'#35d3e6',weight:5,opacity:.96};
    if(band==='mid')return {color:'#e3b35d',weight:4,opacity:.9};
    if(band==='high')return {color:'#89a1b9',weight:3,opacity:.78};
    return {color:'#60788f',weight:2.5,opacity:.72};
  }
  function waterloggingPopupMarkup(road){
    const tags=road.tags||{};
    const name=tags.name||tags.ref||'Unnamed mapped road';
    const band=road.terrainBand==='low'?'Relatively lower than nearby sampled roads':road.terrainBand==='mid'?'Middle range of nearby sampled roads':road.terrainBand==='high'?'Relatively higher than nearby sampled roads':'Elevation sample unavailable';
    const elevation=Number.isFinite(road.terrainElevation)?num(road.terrainElevation,1)+' m (GLO-90 grid)':'Not available';
    return '<strong>'+escapeHTML(name)+'</strong><br><span>'+escapeHTML(String(tags.highway||'road').replace(/_/g,' '))+'</span><br>Sampled terrain: '+escapeHTML(elevation)+'<br>Relative position: '+escapeHTML(band)+'<br><br><small>Water depth is not calculated for this road. Relative terrain is only a screening clue.</small>';
  }
  async function fetchWaterloggingOsmContext(lat,lon){
    const query='[out:json][timeout:20];(way(around:450,'+lat+','+lon+')["highway"]["highway"!~"footway|path|steps|track|cycleway|pedestrian|bridleway"];way(around:450,'+lat+','+lon+')["building"];);out tags geom;';
    const endpoints=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
    let lastError=null;
    for(const endpoint of endpoints){
      try{
        const response=await fetch(endpoint,{
          method:'POST',
          headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},
          body:'data='+encodeURIComponent(query),
          signal:AbortSignal.timeout(26000)
        });
        if(!response.ok)throw new Error('OpenStreetMap detail service returned HTTP '+response.status+'.');
        const payload=await response.json();
        if(!Array.isArray(payload.elements))throw new Error('Street map response did not contain a valid feature list.');
        return payload;
      }catch(error){lastError=error;}
    }
    throw new Error(lastError?.message||'Street geometry is temporarily unavailable.');
  }
  async function fetchWaterloggingElevations(samples){
    if(!samples.length)return [];
    const coordinates=samples.slice(0,90);
    const url='https://api.open-meteo.com/v1/elevation?latitude='+
      coordinates.map(point=>point.lat.toFixed(5)).join(',')+
      '&longitude='+coordinates.map(point=>point.lon.toFixed(5)).join(',');
    const response=await getJSON(url,{signal:AbortSignal.timeout(9000)});
    return Array.isArray(response.elevation)?response.elevation:[];
  }
  function waterloggingRoadRank(roads){
    const sampled=roads.filter(road=>Number.isFinite(road.terrainElevation)).sort((a,b)=>a.terrainElevation-b.terrainElevation);
    sampled.forEach((road,index)=>{
      road.terrainRank=sampled.length>1?index/(sampled.length-1):.5;
      road.terrainBand=road.terrainRank<=.25?'low':road.terrainRank<=.5?'mid':'high';
    });
    return sampled.length;
  }
  function native360Shader(gl,type,source){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader)||'Shader compilation failed.';gl.deleteShader(shader);throw new Error(message);}
    return shader;
  }
  function native360MakeProgram(gl){
    const vertex=native360Shader(gl,gl.VERTEX_SHADER,
      'attribute vec3 aPosition;attribute vec3 aColor;attribute vec2 aUv;uniform mat4 uMvp;varying vec3 vColor;varying vec2 vUv;void main(){gl_Position=uMvp*vec4(aPosition,1.0);vColor=aColor;vUv=aUv;}');
    const fragment=native360Shader(gl,gl.FRAGMENT_SHADER,
      'precision mediump float;uniform sampler2D uTexture;uniform bool uTextureMode;varying vec3 vColor;varying vec2 vUv;void main(){gl_FragColor=uTextureMode?texture2D(uTexture,vUv):vec4(vColor,1.0);}');
    const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    gl.deleteShader(vertex);gl.deleteShader(fragment);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'WebGL program could not link.');
    return {program,position:gl.getAttribLocation(program,'aPosition'),color:gl.getAttribLocation(program,'aColor'),uv:gl.getAttribLocation(program,'aUv'),mvp:gl.getUniformLocation(program,'uMvp'),texture:gl.getUniformLocation(program,'uTexture'),textureMode:gl.getUniformLocation(program,'uTextureMode')};
  }
  function native360Multiply(a,b){
    const out=new Float32Array(16);
    for(let col=0;col<4;col++)for(let row=0;row<4;row++){
      out[col*4+row]=a[row]*b[col*4]+a[4+row]*b[col*4+1]+a[8+row]*b[col*4+2]+a[12+row]*b[col*4+3];
    }
    return out;
  }
  function native360Perspective(fov,aspect,near,far){
    const f=1/Math.tan(fov/2),nf=1/(near-far),out=new Float32Array(16);
    out[0]=f/aspect;out[5]=f;out[10]=(far+near)*nf;out[11]=-1;out[14]=2*far*near*nf;
    return out;
  }
  function native360Normalize(v){const length=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/length,v[1]/length,v[2]/length];}
  function native360Cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function native360Dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function native360LookAt(eye,target,up){
    const z=native360Normalize([eye[0]-target[0],eye[1]-target[1],eye[2]-target[2]]);
    const x=native360Normalize(native360Cross(up,z)),y=native360Cross(z,x),out=new Float32Array(16);
    out[0]=x[0];out[1]=y[0];out[2]=z[0];out[3]=0;
    out[4]=x[1];out[5]=y[1];out[6]=z[1];out[7]=0;
    out[8]=x[2];out[9]=y[2];out[10]=z[2];out[11]=0;
    out[12]=-native360Dot(x,eye);out[13]=-native360Dot(y,eye);out[14]=-native360Dot(z,eye);out[15]=1;
    return out;
  }
  function native360AddTriangle(mesh,a,b,d,color,uvA=[0,0],uvB=[0,0],uvD=[0,0]){
    [[a,uvA],[b,uvB],[d,uvD]].forEach(([p,uv])=>{mesh.positions.push(p[0],p[1],p[2]);mesh.colors.push(color[0],color[1],color[2]);mesh.uvs.push(uv[0],uv[1]);});
  }
  function native360AddQuad(mesh,a,b,c,d,color){
    native360AddTriangle(mesh,a,b,c,color);native360AddTriangle(mesh,a,c,d,color);
  }
  function native360BuildSphere(){
    const mesh={positions:[],colors:[],uvs:[]},rings=36,segments=72,radius=600,color=[1,1,1];
    for(let lat=0;lat<rings;lat++){
      const v0=lat/rings,v1=(lat+1)/rings,phi0=v0*Math.PI,phi1=v1*Math.PI;
      for(let lon=0;lon<segments;lon++){
        const u0=lon/segments,u1=(lon+1)/segments,t0=u0*Math.PI*2,t1=u1*Math.PI*2;
        const point=(phi,theta)=>[radius*Math.sin(phi)*Math.sin(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.cos(theta)];
        const a=point(phi0,t0),b=point(phi1,t0),c=point(phi1,t1),d=point(phi0,t1);
        native360AddTriangle(mesh,a,b,c,color,[u0,v0],[u0,v1],[u1,v1]);
        native360AddTriangle(mesh,a,c,d,color,[u0,v0],[u1,v1],[u1,v0]);
      }
    }
    return mesh;
  }
  function native360LocalPoint(point,center){
    const lat=Number(point.lat),lon=Number(point.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon))return null;
    const x=(lon-center.lon)*111320*Math.cos(center.lat*Math.PI/180);
    const z=(lat-center.lat)*111320;
    if(Math.abs(x)>550||Math.abs(z)>550)return null;
    return [x,0,z];
  }
  function native360SceneMesh(data,center){
    const mesh={positions:[],colors:[],uvs:[]};
    const ground=[0.045,0.105,0.12],roadColors={low:[0.05,0.57,0.68],mid:[0.64,0.43,0.18],high:[0.27,0.38,0.47],unknown:[0.18,0.27,0.34]};
    native360AddQuad(mesh,[-550,-0.08,-550],[550,-0.08,-550],[550,-0.08,550],[-550,-0.08,550],ground);
    for(let line=-500;line<=500;line+=50){
      const color=[0.075,0.15,0.17],w=.18;
      native360AddQuad(mesh,[line-w,-.055,-500],[line+w,-.055,-500],[line+w,-.055,500],[line-w,-.055,500],color);
      native360AddQuad(mesh,[-500-w,-.054,line-w],[500+w,-.054,line-w],[500+w,-.054,line+w],[-500-w,-.054,line+w],color);
    }
    (data.roads||[]).slice(0,380).forEach(road=>{
      const points=(road.geometry||[]).map(point=>native360LocalPoint(point,center)).filter(Boolean);
      if(points.length<2)return;
      const tags=road.tags||{},kind=String(tags.highway||'').toLowerCase();
      const width=/motorway|trunk/.test(kind)?13:/primary|secondary/.test(kind)?9:/tertiary/.test(kind)?7:5;
      const color=roadColors[road.terrainBand]||roadColors.unknown;
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
        if(length<.2)continue;
        const ox=(dz/length)*width/2,oz=(-dx/length)*width/2;
        native360AddQuad(mesh,[a[0]+ox,.015,a[2]+oz],[b[0]+ox,.015,b[2]+oz],[b[0]-ox,.015,b[2]-oz],[a[0]-ox,.015,a[2]-oz],color);
      }
    });
    (data.buildings||[]).slice(0,320).forEach(building=>{
      const ring=(building.geometry||[]).map(point=>native360LocalPoint(point,center)).filter(Boolean);
      if(ring.length<3)return;
      if(Math.hypot(ring[0][0]-ring[ring.length-1][0],ring[0][2]-ring[ring.length-1][2])<.5)ring.pop();
      if(ring.length<3)return;
      const tags=building.tags||{};
      const tagged=Number.parseFloat(String(tags.height||'').replace(/[^0-9.]/g,'')),levels=Number.parseFloat(tags['building:levels']||'');
      const height=Number.isFinite(tagged)&&tagged>=2&&tagged<=180?tagged:Number.isFinite(levels)&&levels>0&&levels<=50?levels*3:7;
      const wall=[0.25,0.35,0.43],roof=[0.4,0.53,0.61];
      const roofCenter=ring.reduce((out,p)=>[out[0]+p[0]/ring.length,out[1],out[2]+p[2]/ring.length],[0,height,0]);
      for(let i=0;i<ring.length;i++){
        const a=ring[i],b=ring[(i+1)%ring.length];
        native360AddQuad(mesh,[a[0],.02,a[2]],[b[0],.02,b[2]],[b[0],height,b[2]],[a[0],height,a[2]],wall);
        native360AddTriangle(mesh,[a[0],height,a[2]],[b[0],height,b[2]],roofCenter,roof);
      }
    });
    return mesh;
  }
  function native360UploadMesh(gl,mesh){
    const positions=gl.createBuffer(),colors=gl.createBuffer(),uvs=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,positions);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.positions),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,colors);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.colors),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,uvs);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.uvs),gl.STATIC_DRAW);
    return {positions,colors,uvs,count:mesh.positions.length/3};
  }
  function native360ReplaceSceneBuffers(renderer,mesh){
    if(renderer.sceneBuffers){[renderer.sceneBuffers.positions,renderer.sceneBuffers.colors,renderer.sceneBuffers.uvs].forEach(buffer=>{try{renderer.gl.deleteBuffer(buffer);}catch{}});}
    renderer.sceneBuffers=native360UploadMesh(renderer.gl,mesh);
  }
  function native360SetStatus(message,isError=false){
    const node=$('waterloggingNative360Status');
    if(node){node.textContent=message;node.classList.toggle('is-error',Boolean(isError));}
  }
  function native360Draw(){
    const renderer=state.waterloggingNative360;if(!renderer?.gl||!renderer.program)return;
    const {gl,program}=renderer,canvas=renderer.canvas;
    const width=Math.max(1,Math.floor(canvas.clientWidth*(window.devicePixelRatio||1))),height=Math.max(1,Math.floor(canvas.clientHeight*(window.devicePixelRatio||1)));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);gl.clearColor(.018,.043,.065,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program.program);
    const yaw=renderer.yaw,pitch=renderer.pitch,forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
    const eye=renderer.mode==='panorama'?[0,0,0]:[0,1.7,0],lookDistance=renderer.mode==='panorama'?1:70;
    const target=[eye[0]+forward[0]*lookDistance,eye[1]+forward[1]*lookDistance,eye[2]+forward[2]*lookDistance];
    const projection=native360Perspective(renderer.fov*Math.PI/180,width/height,.05,1600);
    const view=native360LookAt(eye,target,[0,1,0]),mvp=native360Multiply(projection,view);
    gl.uniformMatrix4fv(program.mvp,false,mvp);
    const mesh=renderer.mode==='panorama'?renderer.sphereBuffers:renderer.sceneBuffers;
    if(!mesh)return;
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.positions);gl.enableVertexAttribArray(program.position);gl.vertexAttribPointer(program.position,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.colors);gl.enableVertexAttribArray(program.color);gl.vertexAttribPointer(program.color,3,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.uvs);gl.enableVertexAttribArray(program.uv);gl.vertexAttribPointer(program.uv,2,gl.FLOAT,false,0,0);
    const textured=renderer.mode==='panorama'&&renderer.texture;
    gl.uniform1i(program.textureMode,textured?1:0);
    if(textured){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,renderer.texture);gl.uniform1i(program.texture,0);}
    gl.drawArrays(gl.TRIANGLES,0,mesh.count);
  }
  function native360RequestDraw(){
    const renderer=state.waterloggingNative360;if(!renderer)return;
    if(renderer.frame)cancelAnimationFrame(renderer.frame);
    renderer.frame=0;
    if(renderer.autoRotate){renderer.frame=requestAnimationFrame(native360Animate);return;}
    renderer.frame=requestAnimationFrame(()=>{if(state.waterloggingNative360===renderer){renderer.frame=0;native360Draw();}});
  }
  function native360Animate(){
    const renderer=state.waterloggingNative360;if(!renderer)return;
    if(renderer.autoRotate)renderer.yaw+=.0022;
    native360Draw();
    if(renderer.autoRotate)renderer.frame=requestAnimationFrame(native360Animate);
    else renderer.frame=0;
  }
  function native360EnsureRenderer(){
    const canvas=$('waterloggingNative360Canvas');if(!canvas)return null;
    if(state.waterloggingNative360?.canvas===canvas)return state.waterloggingNative360;
    const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false})||canvas.getContext('experimental-webgl');
    if(!gl){native360SetStatus('This browser could not create a WebGL context. Enable hardware acceleration and reload.',true);return null;}
    try{
      const program=native360MakeProgram(gl),renderer={
        canvas,gl,program,mode:'scene',yaw:0,pitch:-.04,fov:68,autoRotate:false,frame:0,drag:null,
        sceneBuffers:null,sphereBuffers:native360UploadMesh(gl,native360BuildSphere()),texture:null,textureUrl:null,sceneKey:''
      };
      state.waterloggingNative360=renderer;
      canvas.addEventListener('pointerdown',event=>{renderer.drag={x:event.clientX,y:event.clientY};canvas.setPointerCapture?.(event.pointerId);});
      canvas.addEventListener('pointermove',event=>{
        if(!renderer.drag)return;
        const dx=event.clientX-renderer.drag.x,dy=event.clientY-renderer.drag.y;
        renderer.drag={x:event.clientX,y:event.clientY};renderer.yaw-=dx*.005;renderer.pitch=Math.max(-1.35,Math.min(1.35,renderer.pitch-dy*.0045));
        if(!renderer.autoRotate)native360RequestDraw();
      });
      const release=()=>{renderer.drag=null;};
      canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
      canvas.addEventListener('wheel',event=>{event.preventDefault();renderer.fov=Math.max(32,Math.min(95,renderer.fov+Math.sign(event.deltaY)*3));native360RequestDraw();},{passive:false});
      if(window.ResizeObserver){renderer.resizeObserver=new ResizeObserver(()=>native360RequestDraw());renderer.resizeObserver.observe(canvas);}
      else{renderer.resizeHandler=()=>native360RequestDraw();window.addEventListener('resize',renderer.resizeHandler);}
      native360RequestDraw();
      return renderer;
    }catch(error){native360SetStatus('Native 360 renderer failed to initialise: '+error.message,true);return null;}
  }
  function native360LocationKey(){
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    return Number.isFinite(lat)&&Number.isFinite(lon)?lat.toFixed(5)+','+lon.toFixed(5):null;
  }
  function native360OpenPanoramaDB(){
    if(state.waterloggingPanoramaDbPromise)return state.waterloggingPanoramaDbPromise;
    if(!window.indexedDB)return Promise.reject(new Error('This browser does not support local panorama storage.'));
    state.waterloggingPanoramaDbPromise=new Promise((resolve,reject)=>{
      const request=window.indexedDB.open('forecastra-local-360',1);
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains('panoramas'))db.createObjectStore('panoramas',{keyPath:'locationKey'});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error('The local panorama database could not be opened.'));
      request.onblocked=()=>reject(new Error('The local panorama database is blocked by another open tab. Close older FORECASTRA tabs and retry.'));
    }).catch(error=>{state.waterloggingPanoramaDbPromise=null;throw error;});
    return state.waterloggingPanoramaDbPromise;
  }
  async function native360SavePanorama(blob,fileName,width,height,key=native360LocationKey(),locationName=state.location.name){
    if(!key)throw new Error('Choose a valid map location before saving a panorama.');
    const db=await native360OpenPanoramaDB();
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('panoramas','readwrite');
      transaction.objectStore('panoramas').put({
        locationKey:key,locationName:String(locationName||'Selected location'),
        blob,fileName:String(fileName||'local-360-panorama'),width,height,
        savedAt:new Date().toISOString()
      });
      transaction.oncomplete=resolve;
      transaction.onerror=()=>reject(transaction.error||new Error('The browser could not save this panorama.'));
      transaction.onabort=()=>reject(transaction.error||new Error('The browser cancelled panorama storage.'));
    });
    return key;
  }
  async function native360GetPanorama(key=native360LocationKey()){
    if(!key)return null;
    const db=await native360OpenPanoramaDB();
    return new Promise((resolve,reject)=>{
      const transaction=db.transaction('panoramas','readonly');
      const request=transaction.objectStore('panoramas').get(key);
      request.onsuccess=()=>resolve(request.result||null);
      request.onerror=()=>reject(request.error||new Error('The saved panorama could not be read.'));
    });
  }
  async function native360DeletePanorama(){
    const key=native360LocationKey();if(!key)return;
    const db=await native360OpenPanoramaDB();
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('panoramas','readwrite');
      transaction.objectStore('panoramas').delete(key);
      transaction.oncomplete=resolve;
      transaction.onerror=()=>reject(transaction.error||new Error('The saved panorama could not be removed.'));
    });
  }
  async function renderNative360PanoramaBlob(blob,fileName,saveToBrowser=false){
    destroyWaterloggingMapillaryViewer();clearPrivateHomeStreetView();
    const renderer=native360EnsureRenderer();if(!renderer)return false;
    if(!blob||Number(blob.size)>60*1024*1024){native360SetStatus('Choose a panorama smaller than 60 MB.',true);return false;}
    const locationKeyAtStart=native360LocationKey(),locationNameAtStart=state.location.name;
    if(!locationKeyAtStart){native360SetStatus('Choose a valid map location before loading a panorama.',true);return false;}
    const url=URL.createObjectURL(blob);
    return new Promise(resolve=>{
      const imageElement=new Image();
      imageElement.onload=async()=>{
        try{
          if(native360LocationKey()!==locationKeyAtStart){URL.revokeObjectURL(url);resolve(false);return;}
          const ratio=imageElement.width/imageElement.height;
          if(Math.abs(ratio-2)>.08){
            native360SetStatus('This image is '+imageElement.width+' × '+imageElement.height+'. A full 360° equirectangular panorama must be approximately 2:1.',true);
            URL.revokeObjectURL(url);resolve(false);return;
          }
          const gl=renderer.gl,texture=gl.createTexture();
          if(!texture)throw new Error('The browser could not allocate a panorama texture.');
          gl.bindTexture(gl.TEXTURE_2D,texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,1);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,imageElement);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          if(renderer.texture)gl.deleteTexture(renderer.texture);
          renderer.texture=texture;renderer.mode='panorama';renderer.yaw=0;renderer.pitch=0;renderer.fov=75;
          renderer.panoramaLocationKey=locationKeyAtStart;
          if(renderer.textureUrl)URL.revokeObjectURL(renderer.textureUrl);
          renderer.textureUrl=url;
          const empty=$('waterloggingNative360Empty');if(empty)empty.hidden=true;
          updateWaterloggingNative360Depth();
          const label=$('waterloggingNative360ModeLabel');
          if(label)label.textContent='LOCAL 360° PHOTO · '+imageElement.width+' × '+imageElement.height;
          let saved=false;
          if(saveToBrowser){
            try{await native360SavePanorama(blob,fileName,imageElement.width,imageElement.height,locationKeyAtStart,locationNameAtStart);saved=true;}
            catch(error){console.warn('Panorama is viewable but could not be saved locally:',error);}
          }
          native360SetStatus('360° photo loaded · '+imageElement.width+' × '+imageElement.height+' px · '+(saved?'saved in this browser for '+state.location.name:'viewing this session only; local storage was unavailable')+'. Drag to look around.');
          native360RequestDraw();resolve(true);
        }catch(error){
          URL.revokeObjectURL(url);
          native360SetStatus('The image could not be mapped onto the native 360° sphere: '+(error?.message||error),true);
          resolve(false);
        }
      };
      imageElement.onerror=()=>{URL.revokeObjectURL(url);native360SetStatus('The selected image could not be read.',true);resolve(false);};
      imageElement.src=url;
    });
  }
  async function loadNative360Panorama(file){
    if(!file)return false;
    if(!/^image\/(jpeg|png|webp)$/i.test(file.type||'')){native360SetStatus('Choose a JPG, PNG or WebP 360° panorama.',true);return false;}
    return renderNative360PanoramaBlob(file,file.name,true);
  }

  function destroyWaterloggingMapillaryViewer(){
    clearPrivateHomeStreetView();
    const viewer=state.waterloggingMapillaryViewer;
    if(viewer){try{viewer.remove();}catch(error){console.warn('Mapillary viewer cleanup:',error);}}
    state.waterloggingMapillaryViewer=null;
    const node=$('waterloggingMapillaryViewer');
    if(node){node.hidden=true;node.replaceChildren();}
    const panoramaxWrap=$('waterloggingPanoramaxCaptureFrameWrap');
    if(panoramaxWrap)panoramaxWrap.hidden=true;
    const canvas=$('waterloggingNative360Canvas');
    if(canvas)canvas.hidden=false;
  }
  function waterloggingMapillaryToken(){
    const token=String(state.config?.mapillaryAccessToken||window.FORECASTRA_CONFIG?.mapillaryAccessToken||'').trim();
    return token.startsWith('MLY|')?token:'';
  }
  async function loadWaterloggingMapillaryLibrary(){
    if(window.mapillary?.Viewer)return window.mapillary;
    if(state.waterloggingMapillaryScriptPromise)return state.waterloggingMapillaryScriptPromise;
    state.waterloggingMapillaryScriptPromise=new Promise((resolve,reject)=>{
      if(!$('forecastraMapillaryCss')){
        const css=document.createElement('link');
        css.id='forecastraMapillaryCss';
        css.rel='stylesheet';
        css.href='https://unpkg.com/mapillary-js@4.1.2/dist/mapillary.css';
        document.head.appendChild(css);
      }
      const existing=document.querySelector('script[data-forecastra-mapillary]');
      const script=existing||document.createElement('script');
      const finish=()=>{
        if(window.mapillary?.Viewer)resolve(window.mapillary);
        else reject(new Error('MapillaryJS loaded without exposing its Viewer API.'));
      };
      script.addEventListener('load',finish,{once:true});
      script.addEventListener('error',()=>reject(new Error('MapillaryJS could not be downloaded. Check your connection.')),{once:true});
      if(!existing){
        script.src='https://unpkg.com/mapillary-js@4.1.2/dist/mapillary.js';
        script.async=true;
        script.dataset.forecastraMapillary='true';
        document.head.appendChild(script);
      }
    }).catch(error=>{
      state.waterloggingMapillaryScriptPromise=null;
      throw error;
    });
    return state.waterloggingMapillaryScriptPromise;
  }
  function waterloggingMapillaryDistance(image,lat,lon){
    const coordinates=image?.computed_geometry?.coordinates||image?.geometry?.coordinates;
    if(!Array.isArray(coordinates)||coordinates.length<2)return null;
    const imageLon=Number(coordinates[0]),imageLat=Number(coordinates[1]);
    if(!Number.isFinite(imageLat)||!Number.isFinite(imageLon))return null;
    return waterloggingDistanceMeters({lat,lon},{lat:imageLat,lon:imageLon});
  }
  async function fetchMapillary360Photos(lat,lon,requestToken){
    const token=waterloggingMapillaryToken();
    if(!token)throw new Error('A Mapillary READ client token is not configured in FORECASTRA.');
    const fields='id,is_pano,computed_geometry,captured_at,compass_angle,sequence';
    async function requestImages(bbox){
      const bboxParams=new URLSearchParams({
        fields,bbox:bbox.join(','),is_pano:'true',limit:'2000'
      });
      const response=await fetch('https://graph.mapillary.com/images?'+bboxParams.toString(),{
        headers:{Accept:'application/json',Authorization:'OAuth '+token},
        signal:AbortSignal.timeout(18000),cache:'no-store'
      });
      if(!response.ok){
        let detail='';try{detail=(await response.text()).slice(0,180);}catch{}
        throw new Error('Mapillary panorama search returned HTTP '+response.status+(detail?' · '+detail:'')+'.');
      }
      const payload=await response.json();
      return Array.isArray(payload?.data)?payload.data:[];
    }
    const isPanorama=image=>image?.is_pano===true||image?.is_pano==='true'||image?.is_pano===1;
    const toCandidates=images=>images.filter(image=>image?.id&&isPanorama(image))
      .map(image=>({image,id:String(image.id),distance:waterloggingMapillaryDistance(image,lat,lon)}))
      .filter(item=>item.distance!==null&&item.distance<=5000)
      .sort((a,b)=>a.distance-b.distance);
    // Mapillary's /images bbox search is limited to small boxes. Search nine
    // overlapping tiles instead of sending an invalid lat/lng/radius+bbox mix.
    // The grid covers roughly 5 km around any selected point in India.
    const latStep=.045,latHalf=.0225;
    const lonStep=.045,lonHalf=.0225;
    const offsets=[-1,0,1],boxes=[];
    offsets.forEach(north=>offsets.forEach(east=>{
      const centerLat=lat+north*latStep,centerLon=lon+east*lonStep;
      boxes.push([
        (centerLon-lonHalf).toFixed(6),(centerLat-latHalf).toFixed(6),
        (centerLon+lonHalf).toFixed(6),(centerLat+latHalf).toFixed(6)
      ]);
    }));
    const settled=await Promise.allSettled(boxes.map(bbox=>requestImages(bbox)));
    if(requestToken!==state.waterloggingMapillaryRequestToken)return [];
    const combined=new Map(),failures=[];
    settled.forEach(result=>{
      if(result.status==='rejected'){failures.push(result.reason);return;}
      toCandidates(result.value).forEach(item=>{
        const previous=combined.get(item.id);
        if(!previous||item.distance<previous.distance)combined.set(item.id,item);
      });
    });
    if(combined.size)return Array.from(combined.values()).sort((a,b)=>a.distance-b.distance);
    // Keep service errors distinct from a genuine empty-coverage result.
    if(failures.length===boxes.length)throw new Error(failures[0]?.message||'All Mapillary panorama search tiles failed.');
    return [];
  }
  async function loadMapillary360Panorama(expectedKey=native360LocationKey()){
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon),token=waterloggingMapillaryToken();
    if(!expectedKey||!Number.isFinite(lat)||!Number.isFinite(lon)||!token)return false;
    const requestToken=(state.waterloggingMapillaryRequestToken||0)+1;
    state.waterloggingMapillaryRequestToken=requestToken;
    const label=$('waterloggingNative360ModeLabel'),empty=$('waterloggingNative360Empty'),sourceNode=$('waterloggingNative360Source');
    if(label)label.textContent='SEARCHING MAPILLARY 360°…';
    if(empty)empty.hidden=true;
    if(sourceNode){sourceNode.hidden=true;sourceNode.textContent='';}
    native360SetStatus('Searching Mapillary for contributor-captured 360° panoramas within 5 km of '+state.location.name+'…');
    try{
      const [library,candidates]=await Promise.all([
        loadWaterloggingMapillaryLibrary(),
        fetchMapillary360Photos(lat,lon,requestToken)
      ]);
      if(requestToken!==state.waterloggingMapillaryRequestToken||native360LocationKey()!==expectedKey)return false;
      if(!candidates.length){
        native360SetStatus('Mapillary returned no verified 360° panorama within the selected 5 km area. Checking the KartaView public imagery source next.');
        if(label)label.textContent='NO MAPILLARY 360° CAPTURE · CHECKING KARTAVIEW';
        return false;
      }
      const container=$('waterloggingMapillaryViewer'),canvas=$('waterloggingNative360Canvas');
      if(!container)throw new Error('The Mapillary viewer container is missing.');
      destroyWaterloggingMapillaryViewer();
      container.hidden=false;
      if(canvas)canvas.hidden=true;
      for(const candidate of candidates.slice(0,8)){
        if(requestToken!==state.waterloggingMapillaryRequestToken||native360LocationKey()!==expectedKey)return false;
        let viewer=null;
        try{
          viewer=new library.Viewer({accessToken:token,container,imageId:null,trackResize:true});
          state.waterloggingMapillaryViewer=viewer;
          await viewer.moveTo(candidate.id);
          if(requestToken!==state.waterloggingMapillaryRequestToken||native360LocationKey()!==expectedKey){
            if(state.waterloggingMapillaryViewer===viewer)destroyWaterloggingMapillaryViewer();
            return false;
          }
          if(empty)empty.hidden=true;
          updateWaterloggingNative360Depth();
          const distance=Number.isFinite(candidate.distance)?Math.round(candidate.distance):null;
          if(label)label.textContent='MAPILLARY VERIFIED 360°'+(distance!==null?' · '+distance+' M AWAY':'');
          if(sourceNode){
            const url='https://www.mapillary.com/app/?pKey='+encodeURIComponent(candidate.id);
            sourceNode.innerHTML='Source: <a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Mapillary street imagery</a> · verified panoramic capture'+(distance!==null?' · '+distance+' m from selected point':'')+'.';
            sourceNode.hidden=false;
          }
          native360SetStatus('Mapillary 360° panorama loaded. Drag to look around and use the viewer navigation to explore connected captures. Imagery availability depends on public contributor coverage.');
          return true;
        }catch(error){
          if(viewer){try{viewer.remove();}catch{}}
          if(state.waterloggingMapillaryViewer===viewer)state.waterloggingMapillaryViewer=null;
          console.warn('Mapillary panorama candidate failed:',candidate.id,error);
        }
      }
      if(container)container.hidden=true;
      if(canvas)canvas.hidden=false;
      if(empty)empty.hidden=false;
      if(label)label.textContent='MAPILLARY PANORAMAS COULD NOT BE LOADED · CHECKING KARTAVIEW';
      native360SetStatus('Mapillary returned 360° image records, but MapillaryJS could not load them. Checking KartaView next.');
      return false;
    }catch(error){
      destroyWaterloggingMapillaryViewer();
      if(label)label.textContent='MAPILLARY UNAVAILABLE · CHECKING KARTAVIEW';
      native360SetStatus('Mapillary search could not complete: '+(error?.message||error)+'. Checking KartaView next.');
      return false;
    }
  }
  async function loadPublic360Panorama(expectedKey=native360LocationKey()){
    const loaded=await loadMapillary360Panorama(expectedKey);
    if(loaded)return true;
    if(native360LocationKey()!==expectedKey)return false;
    return loadKartaView360Panorama(expectedKey);
  }
  function kartaViewPhotoRows(payload){
    const candidates=[payload?.result?.data,payload?.result?.data?.photos,payload?.result?.photos,payload?.data,payload?.photos];
    for(const candidate of candidates){
      if(Array.isArray(candidate))return candidate;
      if(candidate&&Array.isArray(candidate.data))return candidate.data;
      if(candidate&&Array.isArray(candidate.photos))return candidate.photos;
      if(candidate&&typeof candidate==='object'&&(candidate.id||candidate.photoId))return [candidate];
    }
    return [];
  }
  function kartaViewIsFullSphere(photo){
    const fov=Number(photo?.fieldOfView??photo?.data?.fieldOfView);
    const projection=String(photo?.projection??photo?.data?.projection??'').trim().toUpperCase();
    return Number.isFinite(fov)&&fov>=359.5&&['SPHERE','SPHERICAL','EQUIRECTANGULAR'].includes(projection);
  }
  async function fetchKartaView360Photos(lat,lon,requestToken){
    const offsets=[-2500,0,2500],cosLat=Math.max(.2,Math.cos(lat*Math.PI/180)),points=[];
    offsets.forEach(north=>offsets.forEach(east=>points.push({
      lat:lat+north/111320,lon:lon+east/(111320*cosLat)
    })));
    const failures=[];
    const batches=await Promise.all(points.map(async point=>{
      const params=new URLSearchParams({
        lat:point.lat.toFixed(6),lng:point.lon.toFixed(6),zoomLevel:'18',
        radius:'2500',itemsPerPage:'100',fieldOfView:'360',projection:'SPHERE',join:'sequence'
      });
      try{
        const response=await fetch('https://api.kartaview.org/2.0/photo/?'+params.toString(),{
          headers:{Accept:'application/json'},signal:AbortSignal.timeout(16000),cache:'no-store'
        });
        if(!response.ok)throw new Error('KartaView returned HTTP '+response.status+'.');
        const payload=await response.json();
        if(requestToken!==state.waterloggingKarta360RequestToken)return [];
        return kartaViewPhotoRows(payload);
      }catch(error){failures.push(error);return [];}
    }));
    if(requestToken!==state.waterloggingKarta360RequestToken)return {photos:[],failures,cancelled:true};
    const unique=new Map();
    batches.flat().forEach(photo=>{
      const data=photo?.data&&typeof photo.data==='object'?photo.data:photo;
      if(!kartaViewIsFullSphere(data))return;
      const photoLat=Number(data?.lat??data?.matchLat),photoLon=Number(data?.lng??data?.matchLng);
      const fileUrls=[data?.fileurlProc,data?.fileurl].filter((url,index,array)=>typeof url==='string'&&url.startsWith('https://')&&array.indexOf(url)===index);
      if(!Number.isFinite(photoLat)||!Number.isFinite(photoLon)||!fileUrls.length)return;
      const distance=waterloggingDistanceMeters({lat,lon},{lat:photoLat,lon:photoLon});
      if(distance>5000)return;
      const id=String(data?.id??data?.photoId??photo?.id??fileUrls[0]);
      const previous=unique.get(id);
      if(!previous||distance<previous.distance)unique.set(id,{photo:data,fileUrls,distance,id});
    });
    return {photos:Array.from(unique.values()).sort((a,b)=>a.distance-b.distance),failures,cancelled:false};
  }
  async function displayKartaView360Candidate(candidate,index,expectedKey,requestToken){
    for(const fileUrl of candidate.fileUrls||[]){
      if(requestToken!==state.waterloggingKarta360RequestToken||native360LocationKey()!==expectedKey)return false;
      try{
        const response=await fetch(fileUrl,{mode:'cors',signal:AbortSignal.timeout(18000),cache:'no-store'});
        if(!response.ok)throw new Error('Panorama image returned HTTP '+response.status+'.');
        const blob=await response.blob();
        const loaded=await renderNative360PanoramaBlob(blob,'kartaview-360-'+candidate.id+'.jpg',false);
        if(!loaded)continue;
        const renderer=state.waterloggingNative360;
        if(renderer){
          renderer.panoramaSource='KartaView';renderer.panoramaPhotoId=candidate.id;
          const heading=Number(candidate.photo?.heading);
          renderer.yaw=Number.isFinite(heading)?heading*Math.PI/180:0;
          native360RequestDraw();
        }
        const distance=Math.round(candidate.distance),total=state.waterloggingKarta360Candidates?.length||1;
        const select=$('waterlogging360CaptureSelect');if(select)select.value=String(index);
        const label=$('waterloggingNative360ModeLabel');
        if(label)label.textContent='KARTAVIEW 360° · '+(index+1)+' / '+total+' · '+distance+' M AWAY';
        const sourceNode=$('waterloggingNative360Source');
        if(sourceNode){sourceNode.innerHTML='Source: <a href="https://kartaview.org/" target="_blank" rel="noopener noreferrer">KartaView street imagery</a> · '+distance+' m from selected point · full 360° spherical capture.';sourceNode.hidden=false;}
        native360SetStatus('Showing verified KartaView panorama '+(index+1)+' of '+total+' found within 1 km. Use the capture selector to view the other captures.');
        return true;
      }catch(error){console.warn('KartaView panorama file variant failed:',candidate.id,error);}
    }
    return false;
  }
  async function loadKartaView360Panorama(expectedKey=native360LocationKey()){
    destroyWaterloggingMapillaryViewer();
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(!expectedKey||!Number.isFinite(lat)||!Number.isFinite(lon))return false;
    const token=(state.waterloggingKarta360RequestToken||0)+1;
    state.waterloggingKarta360RequestToken=token;
    const label=$('waterloggingNative360ModeLabel'),empty=$('waterloggingNative360Empty'),sourceNode=$('waterloggingNative360Source');
    const select=$('waterlogging360CaptureSelect');
    if(label)label.textContent='SEARCHING KARTAVIEW 360°…';
    if(empty)empty.hidden=true;
    if(sourceNode){sourceNode.hidden=true;sourceNode.textContent='';}
    if(select){select.hidden=true;select.replaceChildren();}
    native360SetStatus('Searching KartaView across an overlapping 5 km search grid around '+state.location.name+' · requiring full 360° spherical metadata…');
    const result=await fetchKartaView360Photos(lat,lon,token);
    if(result.cancelled||token!==state.waterloggingKarta360RequestToken||native360LocationKey()!==expectedKey)return false;
    if(!result.photos.length){
      state.waterloggingKarta360Candidates=[];
      if(label)label.textContent=result.failures.length===9?'PUBLIC 360° SEARCH UNAVAILABLE':'NO PUBLIC 360° CAPTURE FOUND';
      const hadUsableResponse=result.failures.length<9;
      if(empty)empty.hidden=false;
      native360SetStatus(hadUsableResponse
        ?'No KartaView full 360° spherical panorama was found within 5 km of this selected point. Standard photos are deliberately ignored. Mapillary and Google Maps coverage are checked separately.'
        :'KartaView could not be reached from this browser right now. Try again or use Google Maps 360° as the external street-view option.',!hadUsableResponse);
      return false;
    }
    state.waterloggingKarta360Candidates=result.photos;
    if(select){
      result.photos.forEach((candidate,index)=>{
        const option=document.createElement('option');
        option.value=String(index);
        option.textContent=(index+1)+'. '+Math.round(candidate.distance)+' m · '+(candidate.photo?.shotDate||candidate.photo?.dateAdded||'KartaView capture');
        select.appendChild(option);
      });
      select.hidden=result.photos.length<2;
    }
    for(let index=0;index<result.photos.length;index++){
      if(token!==state.waterloggingKarta360RequestToken||native360LocationKey()!==expectedKey)return false;
      if(await displayKartaView360Candidate(result.photos[index],index,expectedKey,token))return true;
    }
    if(label)label.textContent='NO USABLE PUBLIC 360° IMAGE';
    if(empty)empty.hidden=false;
    native360SetStatus('KartaView returned spherical-image records, but none of the available image files could be loaded as valid 2:1 equirectangular panoramas. No ordinary photo was substituted.',true);
    return false;
  }
  function openGoogleMaps360ForSelectedLocation(){
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)){native360SetStatus('Select a map location before opening Street View.',true);return;}
    const url=new URL('https://www.google.com/maps/@');
    url.searchParams.set('api','1');
    url.searchParams.set('map_action','pano');
    url.searchParams.set('viewpoint',lat.toFixed(6)+','+lon.toFixed(6));
    window.open(url.toString(),'_blank','noopener,noreferrer');
    native360SetStatus('Opening Google Maps Street View at the selected point. It will show the nearest available panorama, if coverage exists. This link does not require a Google API key.');
  }

  async function loadStoredNative360Panorama(){
    const key=native360LocationKey(),empty=$('waterloggingNative360Empty');
    if(!key)return false;
    if(loadPrivateHomeStreetView(key))return true;
    const renderer=native360EnsureRenderer();if(!renderer)return false;
    if(renderer.mode==='panorama'&&renderer.panoramaLocationKey===key&&renderer.texture){if(empty)empty.hidden=true;return true;}
    if(empty)empty.hidden=false;
    const label=$('waterloggingNative360ModeLabel');
    if(label)label.textContent='CHECKING LOCAL 360° PHOTOS…';
    try{
      const saved=await native360GetPanorama(key);
      if(native360LocationKey()!==key)return false;
      if(!saved?.blob){
        const onlineLoaded=await loadPublic360Panorama(key);
        if(onlineLoaded)return true;
        if(native360LocationKey()!==key)return false;
        if(label&&label.textContent==='CHECKING LOCAL 360° PHOTOS…')label.textContent='NO VERIFIED 360° STREET VIEW';
        return false;
      }
      const loaded=await renderNative360PanoramaBlob(saved.blob,saved.fileName,false);
      if(loaded)native360SetStatus('Saved local panorama restored for '+(saved.locationName||state.location.name)+' · captured image '+saved.width+' × '+saved.height+' px. Drag to look around.');
      return loaded;
    }catch(error){
      if(label)label.textContent='LOCAL PHOTO STORAGE UNAVAILABLE';
      native360SetStatus('Could not read the saved local panorama: '+(error?.message||error),true);
      return false;
    }
  }
  async function removeNative360Panorama(){
    try{
      await native360DeletePanorama();
      const renderer=state.waterloggingNative360;
      if(renderer){
        if(renderer.texture)renderer.gl.deleteTexture(renderer.texture);
        renderer.texture=null;renderer.mode='scene';renderer.panoramaLocationKey=null;
        if(renderer.textureUrl)URL.revokeObjectURL(renderer.textureUrl);
        renderer.textureUrl=null;native360RequestDraw();
      }
      const empty=$('waterloggingNative360Empty');if(empty)empty.hidden=false;
      const label=$('waterloggingNative360ModeLabel');if(label)label.textContent='NO LOCAL 360° PHOTO';
      native360SetStatus('The saved panorama for this selected location was removed from this browser.');
    }catch(error){native360SetStatus('Could not remove the saved panorama: '+(error?.message||error),true);}
  }
    function waterloggingHumanDepthLabel(depthCm){
    if(depthCm<5)return 'Below ankle level';
    if(depthCm<15)return 'Around ankle level';
    if(depthCm<45)return 'Lower-shin level';
    if(depthCm<90)return 'Between shin and knee level';
    if(depthCm<120)return 'Between knee and waist level';
    if(depthCm<150)return 'Between waist and chest level';
    if(depthCm<170)return 'Around shoulder level';
    return 'At or above the 170 cm head reference';
  }
  function updateWaterloggingNative360Depth(){
    const depth=Math.max(0,Number(state.waterloggingPondedDepthMm)||0),depthCm=depth/10;
    const node=$('waterloggingNative360WaterBadge');
    if(node){
      const value=node.querySelector('[data-native-water-depth]');
      if(value)value.textContent=num(depth,1)+' mm · '+num(depthCm,2)+' cm';
      const sub=node.querySelector('[data-native-water-label]');
      if(sub)sub.textContent='Calculated water-equivalent depth · model estimate, not a street measurement';
    }
    const mapillary=$('waterloggingMapillaryViewer');
    const panoramax=$('waterloggingPanoramaxCaptureFrameWrap');
    const homeFrame=$('waterloggingHomeStreetViewFrame');
    const canvas=$('waterloggingNative360Canvas');
    const nativePanorama=Boolean(canvas&&!canvas.hidden&&state.waterloggingNative360?.mode==='panorama'&&state.waterloggingNative360?.texture);
    const hasPanorama=Boolean((mapillary&&!mapillary.hidden)||(panoramax&&!panoramax.hidden)||(homeFrame&&!homeFrame.hidden)||nativePanorama);
    const hasModel=Boolean(state.waterloggingWaterModelResult&&Number.isFinite(depth)&&depth>0.05);
    const enabled=state.waterloggingVisualWaterEnabled!==false;
    const overlay=$('waterloggingNative360WaterOverlay');
    const caption=overlay?.querySelector('[data-native-water-overlay-depth]');
    if(overlay){
      const visible=enabled&&hasModel&&hasPanorama;
      overlay.hidden=!visible;
      overlay.setAttribute('aria-hidden',String(!visible));
      overlay.style.setProperty('--water-overlay-opacity',String(Math.max(.32,Math.min(.62,.32+Math.sqrt(depth/100)*.12))));
      overlay.style.setProperty('--water-overlay-height',Math.max(13,Math.min(72,13+(depthCm/170)*59))+'%');
      if(caption){const language=currentLanguage();const prefix=language==='ta'?'AI நீர் காட்சி':language==='hi'?'AI जल दृश्य':'AI WATER VISUAL';const suffix=language==='ta'?' செ.மீ. நீருக்கு இணையான ஆழம்':language==='hi'?' सेमी जल-समतुल्य गहराई':' cm water-equivalent depth';caption.textContent=prefix+' · '+num(depthCm,2)+suffix;}
      const value=$('waterloggingHumanDepthValue'),level=$('waterloggingHumanDepthLevel');
      const fill=$('waterloggingHumanDepthFill'),marker=$('waterloggingHumanDepthMarker');
      if(value)value.textContent=num(depthCm,2)+' cm';
      if(level)level.textContent=hasModel?waterloggingHumanDepthLabel(depthCm):'Waiting for model estimate';
      const percent=Math.max(0,Math.min(100,depthCm/170*100));
      if(fill)fill.style.height=percent+'%';
      if(marker)marker.style.bottom=percent+'%';
    }
    const toggle=$('waterloggingWaterOverlayToggle');
    if(toggle){
      toggle.disabled=!hasModel;
      toggle.textContent=!hasModel?'Water overlay · no modelled ponding':!hasPanorama?'Water overlay · waiting for 360°':('Blue AI water visual · '+(enabled?'ON':'OFF'));
      toggle.classList.toggle('active',enabled&&hasModel&&hasPanorama);
      toggle.setAttribute('aria-pressed',String(enabled&&hasModel));
      toggle.title='Show or hide the translucent blue model-illustration and its human-scale depth guide.';
    }
  }
  async function buildWaterloggingNativeScene(force=false){
    destroyWaterloggingMapillaryViewer();
    const canvas=$('waterloggingNative360Canvas');if(!canvas)return;
    const renderer=native360EnsureRenderer();if(!renderer)return;
    if(renderer.mode==='panorama'){
      renderer.mode='scene';
      const modeLabel=$('waterloggingNative360ModeLabel');
      if(modeLabel)modeLabel.textContent='NATIVE 3D RECONSTRUCTION';
    }
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)){native360SetStatus('Choose a valid map location first.',true);return;}
    const key=lat.toFixed(5)+','+lon.toFixed(5);
    if(!force&&state.waterloggingStreetDataLocationKey===key&&state.waterloggingStreetData){
      native360ReplaceSceneBuffers(renderer,native360SceneMesh(state.waterloggingStreetData,{lat,lon}));
      renderer.sceneKey=key;
      const label=$('waterloggingNative360ModeLabel');if(label)label.textContent='NATIVE 3D RECONSTRUCTION · '+(state.waterloggingStreetData.roads?.length||0)+' ROADS · '+(state.waterloggingStreetData.buildings?.length||0)+' BUILDINGS';
      native360SetStatus('Local 360° scene loaded for '+state.location.name+'. Drag to rotate; scroll to zoom.');
      native360RequestDraw();return;
    }
    const token=(state.waterloggingStreetDataRequestToken||0)+1;state.waterloggingStreetDataRequestToken=token;
    native360SetStatus('Building your native 360° scene from nearby mapped roads and building footprints…');
    const modeLabel=$('waterloggingNative360ModeLabel');if(modeLabel)modeLabel.textContent='BUILDING LOCAL 3D SCENE…';
    try{
      const payload=await fetchWaterloggingOsmContext(lat,lon);
      if(token!==state.waterloggingStreetDataRequestToken||state.page!=='Waterlogging & Stagnant Water')return;
      const ways=(payload.elements||[]).filter(item=>item?.type==='way'&&Array.isArray(item.geometry)&&item.geometry.length>=2);
      const roads=ways.filter(item=>item.tags?.highway).map(item=>({id:item.id,tags:item.tags||{},geometry:item.geometry.map(point=>({lat:Number(point.lat),lon:Number(point.lon)}))}));
      const buildings=ways.filter(item=>item.tags?.building||item.tags?.['building:part']).map(item=>({id:item.id,tags:item.tags||{},geometry:item.geometry.map(point=>({lat:Number(point.lat),lon:Number(point.lon)}))}));
      state.waterloggingStreetData={roads,buildings};state.waterloggingStreetDataLocationKey=key;
      native360ReplaceSceneBuffers(renderer,native360SceneMesh(state.waterloggingStreetData,{lat,lon}));
      renderer.sceneKey=key;
      if(state.waterloggingStreetMap)renderWaterloggingStreetMap();
      const pieces=[];
      if(roads.length)pieces.push(roads.length+' roads');
      if(buildings.length)pieces.push(buildings.length+' buildings');
      if(modeLabel)modeLabel.textContent='NATIVE 3D RECONSTRUCTION · '+pieces.join(' · ').toUpperCase();
      native360SetStatus(pieces.length
        ?'FORECASTRA generated a rotatable 360° local scene using '+pieces.join(' and ')+'. This is a mapped 3D reconstruction, not street-level photography.'
        :'No mapped roads or building footprints were returned for this point. Move the map marker to a built-up area or load a local 360° panorama.');
      native360RequestDraw();
    }catch(error){
      if(token!==state.waterloggingStreetDataRequestToken)return;
      native360SetStatus('Could not build the local 3D scene: '+(error?.message||'map geometry is unavailable')+'. You can still load a local 360° panorama.',true);
      if(modeLabel)modeLabel.textContent='LOCAL 3D SCENE · DATA UNAVAILABLE';
      native360ReplaceSceneBuffers(renderer,native360SceneMesh({roads:[],buildings:[]},{lat,lon}));
      native360RequestDraw();
    }
    updateWaterloggingNative360Depth();
  }
  function destroyWaterloggingNative360(){
    destroyWaterloggingMapillaryViewer();clearPrivateHomeStreetView();
    const renderer=state.waterloggingNative360;if(!renderer)return;
    if(renderer.frame)cancelAnimationFrame(renderer.frame);
    renderer.resizeObserver?.disconnect();
    if(renderer.resizeHandler)window.removeEventListener('resize',renderer.resizeHandler);
    const gl=renderer.gl;
    [renderer.sceneBuffers,renderer.sphereBuffers].filter(Boolean).forEach(mesh=>[mesh.positions,mesh.colors,mesh.uvs].forEach(buffer=>{try{gl.deleteBuffer(buffer);}catch{}}));
    if(renderer.texture)try{gl.deleteTexture(renderer.texture);}catch{}
    if(renderer.textureUrl)URL.revokeObjectURL(renderer.textureUrl);
    try{gl.deleteProgram(renderer.program.program);}catch{}
    state.waterloggingNative360=null;
  }
  function renderWaterloggingStreetMap(){
    const map=state.waterloggingStreetMap,data=state.waterloggingStreetData;
    if(!map||!data||!window.L)return;
    if(state.waterloggingRoadLayer)map.removeLayer(state.waterloggingRoadLayer);
    if(state.waterloggingBuildingLayer)map.removeLayer(state.waterloggingBuildingLayer);
    const roadLayer=L.layerGroup();
    const roads=(data.roads||[]).slice(0,320);
    roads.forEach(road=>{
      const points=(road.geometry||[]).map(point=>[Number(point.lat),Number(point.lon)]).filter(point=>Number.isFinite(point[0])&&Number.isFinite(point[1]));
      if(points.length<2)return;
      const style=waterloggingTerrainStyle(road.terrainBand);
      L.polyline(points,style).bindPopup(waterloggingPopupMarkup(road),{maxWidth:280}).addTo(roadLayer);
    });
    roadLayer.addTo(map);state.waterloggingRoadLayer=roadLayer;
    const buildings=L.geoJSON({
      type:'FeatureCollection',
      features:(data.buildings||[]).slice(0,260).map(way=>({
        type:'Feature',
        properties:way.tags||{},
        geometry:{type:'Polygon',coordinates:[(way.geometry||[]).map(point=>[Number(point.lon),Number(point.lat)])]}
      })).filter(feature=>feature.geometry.coordinates[0].length>=4)
    },{style:{color:'#9aafc2',weight:1,fillColor:'#526b83',fillOpacity:.12}}).addTo(map);
    state.waterloggingBuildingLayer=buildings;
    if(state.waterloggingStreetMarker)map.removeLayer(state.waterloggingStreetMarker);
    state.waterloggingStreetMarker=L.circleMarker([state.location.lat,state.location.lon],{
      radius:7,color:'#ffffff',weight:2,fillColor:'#22d3ee',fillOpacity:1
    }).addTo(map).bindPopup('Selected FORECASTRA location');
    const bounds=L.latLngBounds([[state.location.lat-.0045,state.location.lon-.0055],[state.location.lat+.0045,state.location.lon+.0055]]);
    map.fitBounds(bounds,{padding:[14,14],maxZoom:17});
    map.invalidateSize();
    const low=roads.filter(road=>road.terrainBand==='low');
    const lowNode=$('waterloggingLowRoadCount'),roadNode=$('waterloggingRoadCount');
    if(lowNode)lowNode.textContent=String(low.length);
    if(roadNode)roadNode.textContent=String(roads.length);
    const summary=low.slice(0,6).map(road=>{
      const tags=road.tags||{};
      return '<div><strong>'+escapeHTML(tags.name||tags.ref||'Unnamed mapped road')+'</strong><span>'+
        (Number.isFinite(road.terrainElevation)?num(road.terrainElevation,1)+' m · ':'')+
        'relative lower-ground screen</span></div>';
    }).join('');
    const details=$('waterloggingStreetDetails');
    if(details)details.innerHTML='<strong>Potential low-ground sections · terrain screening only</strong>'+
      (summary?'<div class="waterlogging-low-road-list">'+summary+'</div>':'<p>No road segments could be assigned a relative terrain band from the returned samples.</p>')+
      '<p>These are not confirmed waterlogging locations. The elevation grid is about 90 m, so it cannot resolve a road camber, kerb, drain inlet or underpass.</p>';
  }
  function setWaterloggingMapView(viewName){
    const street=$('waterloggingStreetMap'),panel=$('waterloggingNative360Panel'),is360=viewName==='360';
    document.querySelectorAll('[data-waterlogging-view]').forEach(button=>button.classList.toggle('active',button.dataset.waterloggingView===viewName));
    if(street)street.hidden=is360;
    if(panel)panel.hidden=!is360;
    if(is360){
      if(state.waterloggingStreetMap)state.waterloggingStreetMap.invalidateSize();
      native360EnsureRenderer();
      loadStoredNative360Panorama();
      return;
    }
    if(state.waterloggingStreetMap){
      const selected=viewName==='satellite'?state.waterloggingSatelliteLayer:state.waterloggingStreetLayer;
      [state.waterloggingStreetLayer,state.waterloggingSatelliteLayer].filter(Boolean).forEach(layer=>{
        if(state.waterloggingStreetMap.hasLayer(layer))state.waterloggingStreetMap.removeLayer(layer);
      });
      if(selected&&!state.waterloggingStreetMap.hasLayer(selected))selected.addTo(state.waterloggingStreetMap);
      state.waterloggingStreetMap.invalidateSize();
    }
    waterloggingMapStatus(viewName==='satellite'?'Satellite basemap selected.':'Street map selected. Choose a point, then add a local 360° photo for it.');
  }
  async function loadWaterloggingStreetLens(force=false){
    const node=$('waterloggingStreetMap');if(!node)return;
    const lat=Number(state.location.lat),lon=Number(state.location.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)){waterloggingMapStatus('Select a valid location first.',true);return;}
    if(!window.L){
      waterloggingMapStatus('The map library could not load. The native 360° photo viewer remains available.',true);
      native360EnsureRenderer();await loadStoredNative360Panorama();return;
    }
    if(!state.waterloggingStreetMap){
      const map=L.map(node,{scrollWheelZoom:true,zoomControl:true,preferCanvas:true}).setView([lat,lon],16);
      state.waterloggingStreetMap=map;state.intelMaps=state.intelMaps||[];state.intelMaps.push(map);
      state.waterloggingStreetLayer=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
      state.waterloggingSatelliteLayer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Imagery &copy; Esri and its data partners'});
      L.control.scale({imperial:false,metric:true,position:'bottomleft'}).addTo(map);
      map.on('click',event=>{
        const selectedLat=Number(event.latlng.lat.toFixed(5)),selectedLon=Number(event.latlng.lng.toFixed(5));
        selectGlobeLocation(selectedLat,selectedLon);
      });
    }else{
      state.waterloggingStreetMap.setView([lat,lon],Math.max(15,state.waterloggingStreetMap.getZoom()));
    }
    if(state.waterloggingStreetMarker)state.waterloggingStreetMap.removeLayer(state.waterloggingStreetMarker);
    state.waterloggingStreetMarker=L.circleMarker([lat,lon],{radius:7,color:'#ffffff',weight:2,fillColor:'#22d3ee',fillOpacity:1})
      .addTo(state.waterloggingStreetMap).bindPopup('Selected FORECASTRA location · public 360° imagery coverage search.');
    window.requestAnimationFrame(()=>state.waterloggingStreetMap?.invalidateSize());
    native360EnsureRenderer();
    await loadStoredNative360Panorama();
    updateWaterloggingNative360Depth();
    waterloggingMapStatus('Map ready for '+state.location.name+'. Searching public sources for a genuine 360° street capture.');
  }
  async function fetchPanoramax360Photos(lat,lon,requestToken){
    const params=new URLSearchParams({
      place_position:lon.toFixed(6)+','+lat.toFixed(6),
      place_distance:'0-5000',
      filter:'field_of_view = 360',
      sortby:'-ts',
      limit:'100'
    });
    let nextUrl='https://api.panoramax.xyz/api/search?'+params.toString();
    const unique=new Map();
    for(let page=0;page<5&&nextUrl;page++){
      const response=await fetch(nextUrl,{
        headers:{Accept:'application/geo+json, application/json'},
        signal:AbortSignal.timeout(18000),cache:'no-store',credentials:'omit'
      });
      if(!response.ok)throw new Error('Panoramax catalogue returned HTTP '+response.status+'.');
      const payload=await response.json();
      if(requestToken!==state.waterloggingCaptureInventoryRequestToken)return [];
      const features=Array.isArray(payload?.features)?payload.features
        :Array.isArray(payload?.items)?payload.items
        :Array.isArray(payload?.data)?payload.data:[];
      features.forEach(feature=>{
        const id=String(feature?.id||'');
        const coordinates=feature?.geometry?.coordinates;
        const itemLat=Number(coordinates?.[1]),itemLon=Number(coordinates?.[0]);
        if(!id||!Number.isFinite(itemLat)||!Number.isFinite(itemLon))return;
        const properties=feature?.properties||{};
        const fov=Number(properties.field_of_view??properties['field_of_view']??properties['geovisio:field_of_view']);
        if(Number.isFinite(fov)&&fov<359.5)return;
        const distance=waterloggingDistanceMeters({lat,lon},{lat:itemLat,lon:itemLon});
        if(distance>5000)return;
        unique.set(id,{id,feature,properties,lat:itemLat,lon:itemLon,distance});
      });
      const next=Array.isArray(payload?.links)?payload.links.find(link=>link?.rel==='next')?.href:null;
      if(!next){nextUrl=null;break;}
      const candidateUrl=new URL(next,nextUrl);
      if(candidateUrl.protocol!=='https:'||candidateUrl.hostname!=='api.panoramax.xyz')break;
      nextUrl=candidateUrl.toString();
    }
    return Array.from(unique.values()).sort((a,b)=>a.distance-b.distance);
  }
  function waterloggingCaptureDate(value,isUnixMilliseconds=false){
    if(value===null||value===undefined||value==='')return 'Capture date unavailable';
    const date=typeof value==='number'?new Date(isUnixMilliseconds?value:value*1000):new Date(value);
    return Number.isNaN(date.getTime())?'Capture date unavailable':date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
  }
  function renderWaterloggingCaptureInventory(sources){
    const status=$('waterloggingCaptureInventoryStatus'),stats=$('waterloggingCaptureProviderStats'),list=$('waterloggingCaptureInventoryList');
    if(!status||!stats||!list)return;
    const counts=[
      {name:'Mapillary',count:sources.mapillary.length},
      {name:'KartaView',count:sources.kartaview.length},
      {name:'Panoramax',count:sources.panoramax.length}
    ];
    const total=counts.reduce((sum,item)=>sum+item.count,0);
    stats.innerHTML=counts.map(item=>'<div class="waterlogging-capture-stat"><span>'+escapeHTML(item.name)+'</span><strong>'+item.count+'</strong><small>verified 360° records returned</small></div>').join('')+
      '<div class="waterlogging-capture-stat waterlogging-capture-stat-total"><span>Combined</span><strong>'+total+'</strong><small>records across provider catalogues</small></div>';
    const failures=sources.failures||[];
    status.textContent=total
      ? total+' verified 360° capture record(s) returned within 5 km of '+state.location.name+'. A capture may appear on more than one provider.'
      : 'No verified public 360° captures were returned within 5 km of '+state.location.name+'. Use the India-wide map to browse other regions.';
    if(failures.length)status.textContent+=' Some provider searches were unavailable: '+failures.join(' · ');
    const rows=[];
    sources.mapillary.forEach((candidate,index)=>{
      const image=candidate.image||{};
      rows.push({provider:'Mapillary',index,distance:candidate.distance,date:waterloggingCaptureDate(image.captured_at,true),title:'Mapillary panoramic capture',detail:'Contributor image · '+(candidate.id||'')});
    });
    sources.kartaview.forEach((candidate,index)=>{
      const photo=candidate.photo||{};
      rows.push({provider:'KartaView',index,distance:candidate.distance,date:waterloggingCaptureDate(photo.shotDate||photo.dateAdded),title:'KartaView spherical capture',detail:'Community panorama · '+(candidate.id||'')});
    });
    sources.panoramax.forEach((candidate,index)=>{
      rows.push({provider:'Panoramax',index,distance:candidate.distance,date:waterloggingCaptureDate(candidate.properties?.datetime||candidate.properties?.datetimetz),title:'Panoramax equirectangular capture',detail:'Federated public panorama · '+candidate.id});
    });
    rows.sort((a,b)=>(a.distance??Infinity)-(b.distance??Infinity));
    const shown=rows.slice(0,150);
    list.innerHTML=shown.length?shown.map(row=>
      '<article class="waterlogging-capture-row"><div class="waterlogging-capture-row-main"><strong>'+escapeHTML(row.provider)+' · '+escapeHTML(row.title)+'</strong><span>'+escapeHTML(row.date)+' · '+(Number.isFinite(row.distance)?Math.round(row.distance)+' m away':'distance unavailable')+'</span><small>'+escapeHTML(row.detail)+'</small></div><button type="button" class="small-btn" data-open-waterlogging-capture="'+escapeHTML(row.provider)+'" data-capture-index="'+row.index+'">Open 360°</button></article>'
    ).join(''):'<div class="waterlogging-capture-empty">No verified full-sphere public capture was returned by the providers that responded. Ordinary street photos are deliberately excluded.</div>';
    if(rows.length>shown.length)list.insertAdjacentHTML('beforeend','<p class="metric-foot">Showing the nearest '+shown.length+' of '+rows.length+' returned capture records.</p>');
  }
  async function searchWaterlogging360CaptureInventory(){
    const status=$('waterloggingCaptureInventoryStatus'),list=$('waterloggingCaptureInventoryList');
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)){if(status)status.textContent='Select a valid location before searching 360° captures.';return;}
    const requestToken=(state.waterloggingCaptureInventoryRequestToken||0)+1;
    state.waterloggingCaptureInventoryRequestToken=requestToken;
    const mapillaryToken=(state.waterloggingMapillaryRequestToken||0)+1;
    const kartaToken=(state.waterloggingKarta360RequestToken||0)+1;
    state.waterloggingMapillaryRequestToken=mapillaryToken;
    state.waterloggingKarta360RequestToken=kartaToken;
    if(status)status.textContent='Searching Mapillary, KartaView and the Panoramax federated catalogue within 5 km of '+state.location.name+'…';
    if(list)list.innerHTML='<div class="waterlogging-capture-empty">Checking three public 360° imagery catalogues…</div>';
    const tasks=await Promise.allSettled([
      fetchMapillary360Photos(lat,lon,mapillaryToken),
      fetchKartaView360Photos(lat,lon,kartaToken),
      fetchPanoramax360Photos(lat,lon,requestToken)
    ]);
    if(requestToken!==state.waterloggingCaptureInventoryRequestToken)return;
    const mapillary=tasks[0].status==='fulfilled'?tasks[0].value:[];
    const kartaResult=tasks[1].status==='fulfilled'?tasks[1].value:{photos:[]};
    const kartaview=Array.isArray(kartaResult)?kartaResult:(kartaResult?.photos||[]);
    const panoramax=tasks[2].status==='fulfilled'?tasks[2].value:[];
    state.waterloggingMapillaryCandidates=mapillary;
    state.waterloggingKarta360Candidates=kartaview;
    state.waterloggingPanoramaxCandidates=panoramax;
    const failures=[];
    if(tasks[0].status==='rejected')failures.push('Mapillary: '+(tasks[0].reason?.message||'unavailable'));
    if(tasks[1].status==='rejected')failures.push('KartaView: '+(tasks[1].reason?.message||'unavailable'));
    if(tasks[2].status==='rejected')failures.push('Panoramax: '+(tasks[2].reason?.message||'unavailable'));
    renderWaterloggingCaptureInventory({mapillary,kartaview,panoramax,failures});
  }
  async function openMapillaryCaptureFromInventory(index){
    const candidate=state.waterloggingMapillaryCandidates?.[index],token=waterloggingMapillaryToken();
    if(!candidate||!token)return;
    const library=await loadWaterloggingMapillaryLibrary();
    destroyWaterloggingMapillaryViewer();
    const container=$('waterloggingMapillaryViewer'),canvas=$('waterloggingNative360Canvas');
    if(!container)throw new Error('Mapillary viewer container is missing.');
    container.hidden=false;if(canvas)canvas.hidden=true;
    const viewer=new library.Viewer({accessToken:token,container,imageId:null,trackResize:true});
    state.waterloggingMapillaryViewer=viewer;
    await viewer.moveTo(candidate.id);
    const empty=$('waterloggingNative360Empty');if(empty)empty.hidden=true;
    const label=$('waterloggingNative360ModeLabel');
    if(label)label.textContent='MAPILLARY VERIFIED 360° · '+Math.round(candidate.distance)+' M AWAY';
    native360SetStatus('Opened the selected Mapillary full 360° capture. Drag to look around.');
  }
  async function openKartaViewCaptureFromInventory(index){
    const candidate=state.waterloggingKarta360Candidates?.[index];
    if(!candidate)return;
    const token=(state.waterloggingKarta360RequestToken||0)+1;
    state.waterloggingKarta360RequestToken=token;
    await displayKartaView360Candidate(candidate,index,native360LocationKey(),token);
  }
  function openPanoramaxCaptureFromInventory(index){
    const candidate=state.waterloggingPanoramaxCandidates?.[index];
    if(!candidate?.id)return;
    destroyWaterloggingMapillaryViewer();
    clearPrivateHomeStreetView();
    const frame=$('waterloggingPanoramaxCaptureFrame'),wrap=$('waterloggingPanoramaxCaptureFrameWrap'),canvas=$('waterloggingNative360Canvas');
    if(!frame||!wrap)return;
    frame.src='https://api.panoramax.xyz/?pic='+encodeURIComponent(candidate.id)+'&focus=pic';
    wrap.hidden=false;if(canvas)canvas.hidden=true;
    const empty=$('waterloggingNative360Empty');if(empty)empty.hidden=true;
    updateWaterloggingNative360Depth();
    const label=$('waterloggingNative360ModeLabel');if(label)label.textContent='PANORAMAX VERIFIED 360°';
    const source=$('waterloggingNative360Source');
    if(source){source.innerHTML='Source: <a href="https://api.panoramax.xyz/?pic='+encodeURIComponent(candidate.id)+'&focus=pic" target="_blank" rel="noopener noreferrer">Panoramax federated catalogue</a> · '+Math.round(candidate.distance)+' m from selected point.';source.hidden=false;}
    native360SetStatus('Opened the selected Panoramax full 360° panorama. Drag inside the viewer to look around.');
  }
  function openWaterloggingIndiaCoverage(){
    const panel=$('waterloggingIndiaCoveragePanel'),frame=$('waterloggingIndiaPanoramaxFrame');
    if(!panel||!frame)return;
    const mapUrl='https://api.panoramax.xyz/?map=5/22.9734/78.6569&pic_type=equirectangular&focus=map';
    frame.src=mapUrl;panel.hidden=false;
    const mapillary=$('waterloggingMapillaryIndiaLink');
    if(mapillary)mapillary.href='https://www.mapillary.com/app/?lat=22.9734&lng=78.6569&z=5&panos=true';
    const google=$('waterloggingGoogleIndiaLink');
    if(google)google.href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+encodeURIComponent(Number(state.location.lat).toFixed(6)+','+Number(state.location.lon).toFixed(6));
    const apple=$('waterloggingAppleIndiaLink');
    if(apple)apple.href='https://maps.apple.com/?ll='+Number(state.location.lat).toFixed(6)+','+Number(state.location.lon).toFixed(6)+'&z=17';
    native360SetStatus('Panoramax India-wide catalogue opened with the equirectangular 360° imagery filter. Pan and zoom to inspect available capture locations.');
    panel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function closeWaterloggingIndiaCoverage(){
    const panel=$('waterloggingIndiaCoveragePanel'),frame=$('waterloggingIndiaPanoramaxFrame');
    if(panel)panel.hidden=true;
    if(frame)frame.removeAttribute('src');
  }
  function bindWaterloggingStreetLensEvents(){
    try{native360EnsureRenderer();}catch(error){console.warn('Optional native 360° renderer unavailable; rainfall-depth tools remain active:',error);native360SetStatus('The 360° viewer could not initialise in this browser. Rainfall and AI depth tools remain available.',true);}
    document.querySelectorAll('[data-waterlogging-view]').forEach(button=>button.addEventListener('click',()=>setWaterloggingMapView(button.dataset.waterloggingView)));
    document.querySelectorAll('[data-waterlogging-region]').forEach(button=>button.addEventListener('click',()=>setWaterloggingMapRegion(button.dataset.waterloggingRegion)));
    $('refreshWaterloggingStreetMap')?.addEventListener('click',()=>loadWaterloggingStreetLens(true));
    $('waterloggingCaptureSearch')?.addEventListener('click',()=>searchWaterlogging360CaptureInventory());
    $('waterloggingCaptureIndia')?.addEventListener('click',openWaterloggingIndiaCoverage);
    $('waterloggingCloseIndiaCoverage')?.addEventListener('click',closeWaterloggingIndiaCoverage);
    $('waterloggingCaptureInventoryList')?.addEventListener('click',event=>{
      const button=event.target.closest('[data-open-waterlogging-capture]');
      if(!button)return;
      const provider=button.dataset.openWaterloggingCapture,index=Number(button.dataset.captureIndex);
      if(provider==='Mapillary')openMapillaryCaptureFromInventory(index).catch(error=>native360SetStatus('Mapillary panorama could not be opened: '+(error?.message||error),true));
      else if(provider==='KartaView')openKartaViewCaptureFromInventory(index).catch(error=>native360SetStatus('KartaView panorama could not be opened: '+(error?.message||error),true));
      else if(provider==='Panoramax')openPanoramaxCaptureFromInventory(index);
    });
    const fileInput=$('waterloggingNative360File');
    $('waterloggingNative360FindOnline')?.addEventListener('click',()=>loadPublic360Panorama());
    $('waterlogging360CaptureSelect')?.addEventListener('change',event=>{
      const index=Number(event.target.value),candidate=state.waterloggingKarta360Candidates?.[index];
      if(!candidate)return;
      const key=native360LocationKey(),token=(state.waterloggingKarta360RequestToken||0)+1;
      state.waterloggingKarta360RequestToken=token;
      displayKartaView360Candidate(candidate,index,key,token);
    });
    $('useWaterloggingHome')?.addEventListener('click',()=>{
      const home=state.homeLocation||readPrivateHomeLocation();
      if(!home){statusToast('No private Home location is saved in this browser yet.',true);return;}
      selectGlobeLocation(home.lat,home.lon);
    });
    $('waterloggingNative360EmptyFind')?.addEventListener('click',()=>loadPublic360Panorama());
    $('waterloggingNative360GoogleMaps')?.addEventListener('click',openGoogleMaps360ForSelectedLocation);
    if($('waterloggingCaptureInventoryList'))searchWaterlogging360CaptureInventory();
    $('waterloggingNative360EmptyGoogle')?.addEventListener('click',openGoogleMaps360ForSelectedLocation);
    $('waterloggingNative360Upload')?.addEventListener('click',()=>fileInput?.click());
    $('waterloggingNative360EmptyUpload')?.addEventListener('click',()=>fileInput?.click());
    fileInput?.addEventListener('change',event=>{
      const file=event.target.files?.[0];
      event.target.value='';
      if(file)loadNative360Panorama(file);
    });
    $('waterloggingNative360Reset')?.addEventListener('click',()=>{
      const renderer=state.waterloggingNative360;if(!renderer)return;
      renderer.yaw=0;renderer.pitch=0;renderer.fov=75;native360RequestDraw();
    });
    $('waterloggingNative360Auto')?.addEventListener('click',()=>{
      const renderer=state.waterloggingNative360;if(!renderer)return;
      renderer.autoRotate=!renderer.autoRotate;
      const button=$('waterloggingNative360Auto');
      if(button){button.textContent=renderer.autoRotate?'Pause rotation':'Auto rotate';button.classList.toggle('active',renderer.autoRotate);}
      if(renderer.frame)cancelAnimationFrame(renderer.frame);
      renderer.frame=0;
      if(renderer.autoRotate)native360Animate();else native360RequestDraw();
    });
    $('waterloggingNative360Fullscreen')?.addEventListener('click',()=>{
      const stage=$('waterloggingNative360Stage');
      if(document.fullscreenElement)document.exitFullscreen?.();
      else stage?.requestFullscreen?.().catch(error=>native360SetStatus('Fullscreen unavailable: '+error.message,true));
    });
    $('waterloggingNative360Remove')?.addEventListener('click',()=>removeNative360Panorama());
    $('waterloggingWaterOverlayToggle')?.addEventListener('click',()=>{
      state.waterloggingVisualWaterEnabled=state.waterloggingVisualWaterEnabled===false;
      updateWaterloggingNative360Depth();
    });
    $('refreshWaterloggingObservations')?.addEventListener('click',()=>loadWaterloggingStreetLens(true));
    $('useWaterloggingMyLocation')?.addEventListener('click',()=>{
      const button=$('useWaterloggingMyLocation');
      if(!navigator.geolocation){statusToast('This browser does not support location access.',true);return;}
      if(button){button.disabled=true;button.textContent='◎ Finding location…';}
      navigator.geolocation.getCurrentPosition(position=>{
        if(button){button.disabled=false;button.textContent='◎ Use my location';}
        selectGlobeLocation(position.coords.latitude,position.coords.longitude,position.coords.accuracy);
      },error=>{
        if(button){button.disabled=false;button.textContent='◎ Use my location';}
        statusToast(error.code===1?'Location permission was not granted. Select a point on the map instead.':'Current location is unavailable. Select a point on the map instead.',true);
      },{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
    });
    syncWaterloggingRainModeUI();
    document.querySelectorAll('[data-waterlogging-rain-mode]').forEach(button=>button.addEventListener('click',()=>setWaterloggingRainMode(button.dataset.waterloggingRainMode)));
    $('waterloggingRainDuration')?.addEventListener('change',()=>runWaterloggingRainfallModel());
    $('waterloggingRainIntensity')?.addEventListener('input',()=>runWaterloggingRainfallModel());
    $('waterloggingRunoffSurface')?.addEventListener('change',()=>runWaterloggingRainfallModel());
    $('waterloggingInfiltrationCapacity')?.addEventListener('change',()=>runWaterloggingRainfallModel());
    $('waterloggingDrainageCapacity')?.addEventListener('change',()=>runWaterloggingRainfallModel());
    $('waterloggingInitialDepth')?.addEventListener('input',()=>runWaterloggingRainfallModel());
    $('runWaterloggingAIAnalysis')?.addEventListener('click',runWaterloggingAIAnalysis);
    runWaterloggingRainfallModel();
    updateWaterloggingNative360Depth();
  }
  function getManualTrafficObservations() {
    try {
      const rows = JSON.parse(localStorage.getItem('forecastraManualTrafficObservations') || '[]');
      return Array.isArray(rows) ? rows.filter(row => row && Number.isFinite(Number(row.minutes)) && Number(row.minutes) > 0).slice(0,50) : [];
    } catch { return []; }
  }
  function renderManualTrafficObservations() {
    const output = $('trafficManualHistory');
    if (!output) return;
    const rows = getManualTrafficObservations();
    if (!rows.length) {
      output.innerHTML = '<div class="empty-cell">No manual journey observations have been logged in this browser yet.</div>';
      return;
    }
    const body = rows.map(row =>
      '<tr><td>' + escapeHTML(row.observedAt || '') + '</td><td>' + escapeHTML(row.route || 'Unlabelled route') +
      '</td><td>' + escapeHTML(row.context || 'Not stated') + '</td><td>' + num(row.minutes,0) + ' min</td></tr>'
    ).join('');
    output.innerHTML = '<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>OBSERVED AT</th><th>ROUTE LABEL</th><th>CONTEXT</th><th>ACTUAL JOURNEY</th></tr></thead><tbody>' +
      body + '</tbody></table></div><p class="metric-foot">These are manually entered journey observations stored only in this browser. Context labels are user-reported, not independently verified.</p>';
  }
  function trafficImpactPage() {
    const origin=Number(state.location.lat).toFixed(5)+', '+Number(state.location.lon).toFixed(5);
    const fetched=state.trafficFetchedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(state.trafficFetchedAt))+' IST':'Not refreshed yet';
    const routeResult=state.trafficRouteResult?trafficRouteResultMarkup(state.trafficRouteResult):'<div class="info-strip">Enter a destination and calculate a road-network route. The route ETA is separate from live congestion observations.</div>';
    return pageHeading('Traffic Impact','Keyless traffic intelligence · police alerts, observed bus speeds, past disruption reports and road routing','<button class="small-btn" data-go="3D Earth">⌖ &nbsp;Choose map point</button><button class="small-btn" id="refreshTrafficContext">↻ &nbsp;Refresh traffic</button>')+
    '<div class="info-strip">No Google API key is required. FORECASTRA reads public traffic observations and uses the OpenStreetMap road network for route estimates. Bus speeds are measured from public buses and are not direct measurements of every car.</div>'+
    '<section class="content-card traffic-location-card"><div class="api-diagnostics-head"><div><h2>LOCATION DETAILS · AUTO-FILL</h2><p class="metric-foot">Use My Location fills these fields from browser GPS and reverse-geocoded place information.</p></div><span class="status-pill off" id="trafficLocationStatus">AWAITING LOCATION</span></div><div class="traffic-location-grid"><div><span>AREA / LOCALITY</span><strong id="trafficLocationLocality">Not filled yet</strong></div><div><span>CITY</span><strong id="trafficLocationCity">Not filled yet</strong></div><div><span>DISTRICT</span><strong id="trafficLocationDistrict">Not filled yet</strong></div><div><span>STATE</span><strong id="trafficLocationState">Not filled yet</strong></div><div><span>POSTAL CODE</span><strong id="trafficLocationPostal">Not filled yet</strong></div><div><span>COUNTRY</span><strong id="trafficLocationCountry">Not filled yet</strong></div><div><span>LATITUDE</span><strong id="trafficLocationLatitude">Not set</strong></div><div><span>LONGITUDE</span><strong id="trafficLocationLongitude">Not set</strong></div><div><span>GPS ACCURACY</span><strong id="trafficLocationAccuracy">Not set</strong></div></div><p class="metric-foot">A destination or actual journey time cannot be inferred from GPS; those remain user-entered values.</p></section>'+
    '<section class="content-card traffic-india-card"><div class="api-diagnostics-head"><div><h2>LIVE TRAFFIC · INDIA MAP</h2><p class="metric-foot">City-level public-bus speed summaries and nearby observed road segments / police alerts where the feed has coverage.</p></div><div class="traffic-actions"><button class="small-btn" type="button" id="trafficIndiaOverview">View all India</button><button class="small-btn" type="button" id="trafficMapFocusLocation">Focus my location</button></div></div><div id="trafficIndiaMap" class="traffic-india-map" role="region" aria-label="Interactive India traffic map"></div><div class="traffic-map-legend"><span><i class="traffic-legend-dot" style="background:#35c99a"></i>Higher observed bus speed</span><span><i class="traffic-legend-dot" style="background:#f2ad39"></i>Mid-range observed bus speed</span><span><i class="traffic-legend-dot" style="background:#ed625b"></i>Lower observed bus speed / alert</span><span><i class="traffic-legend-dot" style="background:#27c6e6"></i>Selected GPS location</span></div><p class="metric-foot" id="trafficIndiaMapNote">Loading supported Indian city traffic summaries… The map does not represent every road or every private vehicle.</p></section>'+
    '<section class="content-card traffic-source-card"><div class="api-diagnostics-head"><div><h2>LIVE TRAFFIC AROUND THE SELECTED LOCATION</h2><p id="trafficSelectedPlace">'+escapeHTML(state.location.name)+' · '+escapeHTML(origin)+'</p></div><span class="status-pill off" id="trafficProviderStatus">NOT YET REFRESHED</span></div><div id="trafficLiveContent"><div class="info-strip">Loading nearby police alerts and observed bus speeds…</div></div><p class="metric-foot">Source: Reclaim Chennai public traffic API · observed public-bus speeds and traffic-police alerts · last checked '+escapeHTML(fetched)+'. Coverage varies by city and road.</p></section>'+
    '<section class="content-card" style="margin-top:12px"><div class="api-diagnostics-head"><div><h2>PAST TRAFFIC / WATERLOGGING ALERTS NEAR THIS POINT</h2><p>Historical police advisories and their published or expected alert windows</p></div><span class="status-pill off" id="trafficHistoryStatus">HISTORY NOT LOADED</span></div><div id="trafficHistoryContent"><div class="info-strip">Historical local alerts will appear after the live lookup identifies the covered city.</div></div><p class="metric-foot">An alert end time can be an expected clearing time, not proof that traffic remained blocked for the entire period. Historical coverage differs by city.</p></section>'+
    '<section class="content-card" style="margin-top:12px"><h2>KEYLESS ROUTE ESTIMATE</h2><p class="metric-foot">OpenStreetMap / OSRM route distance and routing-engine journey time. This is not a live congestion-adjusted car ETA.</p><form id="trafficRouteForm" class="traffic-route-form"><div class="form-grid"><div class="field"><label for="trafficOrigin">START · ADDRESS OR COORDINATES</label><input id="trafficOrigin" maxlength="180" required value="'+escapeHTML(origin)+'" placeholder="e.g. 13.0827, 80.2707"></div><div class="field"><label for="trafficDestination">DESTINATION · ADDRESS OR COORDINATES</label><input id="trafficDestination" maxlength="180" required placeholder="e.g. Anna Nagar or 13.0878, 80.2101"></div></div><div class="traffic-actions"><button class="small-btn" id="trafficUseSelectedPoint" type="button">Use selected map point</button><button class="small-btn" id="trafficUseCurrentLocation" type="button">Use my location</button><button class="primary-btn" id="trafficCalculate" type="submit">Calculate route</button><a class="small-btn" id="trafficOpenGoogleMaps" href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer">Open Google Maps</a></div></form><div id="trafficResult" class="traffic-result">'+routeResult+'</div></section>'+
    '<section class="content-card" style="margin-top:12px"><h2>BUILD A LOCAL RAIN / FLOOD / CYCLONE JOURNEY RECORD</h2><p class="metric-foot">Public alert history is not a complete traffic-time history. Record a real journey you observed to build a local comparison set. These entries stay in this browser only.</p><form id="trafficObservationForm" class="traffic-log-form"><div class="form-grid"><div class="field"><label for="trafficObservationRoute">ROUTE LABEL · DO NOT ENTER PRIVATE ADDRESSES</label><input id="trafficObservationRoute" maxlength="100" required placeholder="e.g. OMR · Perungudi to Sholinganallur"></div><div class="field"><label for="trafficObservationContext">OBSERVATION CONTEXT</label><select id="trafficObservationContext"><option>Normal conditions</option><option>Rain</option><option>Waterlogging / flooding</option><option>Cyclone-related disruption</option><option>Other disruption</option></select></div><div class="field"><label for="trafficObservationMinutes">ACTUAL JOURNEY TIME · MINUTES</label><input id="trafficObservationMinutes" type="number" min="1" max="1440" step="1" required placeholder="e.g. 85"></div><div class="field"><label for="trafficObservationDate">WHEN WAS IT OBSERVED?</label><input id="trafficObservationDate" type="datetime-local" required></div></div><label class="traffic-consent"><input id="trafficObservationConsent" type="checkbox" required><span>Save this manually entered observation only in this browser. I will not enter private home or school addresses.</span></label><div class="traffic-actions"><button class="primary-btn" type="submit">Save manual observation</button><button class="small-btn" type="button" id="clearTrafficObservations">Clear this browser manual log</button></div></form><div id="trafficManualHistory"></div></section>'+
    '<div class="two-col" style="margin-top:12px"><section class="content-card"><h3>WHAT THE LIVE DATA REPRESENTS</h3><p>Police alerts are published advisories. Bus speeds describe the stop-to-stop roads used by the measured public-bus sample, with a last-hour speed and typical-hour comparison. They do not reveal each private vehicle speed or a complete city-wide queue.</p></section><section class="content-card"><h3>LOCATION & SIM PRIVACY</h3><p>A website cannot read a SIM card carrier location or private network history. FORECASTRA uses only a location manually selected or explicitly shared through browser permission. It does not track people in the background.</p></section></div>';
  }
  function trafficFeatureList(value){if(Array.isArray(value))return value;if(value&&Array.isArray(value.features))return value.features;return [];}
  function trafficTimeLabel(value){const seconds=Number(value);if(!Number.isFinite(seconds)||seconds<=0)return 'Time not supplied';return new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(seconds*1000))+' IST';}
  function trafficDurationLabel(seconds){const value=Number(seconds);if(!Number.isFinite(value)||value<0)return 'Not supplied';const minutes=Math.round(value/60);return minutes>=60?Math.floor(minutes/60)+' h '+(minutes%60)+' min':minutes+' min';}
  function trafficDistanceLabel(metres){const value=Number(metres);return !Number.isFinite(value)?'—':value>=1000?(value/1000).toFixed(2)+' km':Math.round(value)+' m';}
  function trafficRouteResultMarkup(result){
    if(!result||result.ok!==true)return '<div class="info-strip warning-strip">'+escapeHTML(result&&result.message||'The route could not be calculated.')+'</div>';
    const alternatives=(result.alternatives||[]).map((item,index)=>'<tr><td>Alternative '+(index+1)+'</td><td>'+trafficDistanceLabel(item.distance)+'</td><td>'+trafficDurationLabel(item.duration)+'</td></tr>').join('');
    return '<div class="traffic-result-grid"><div class="metric-card"><div class="metric-label">ROUTING-ENGINE TIME</div><div class="metric-value">'+trafficDurationLabel(result.duration)+'</div><div class="metric-foot">OSRM road-network estimate · not live traffic</div></div><div class="metric-card"><div class="metric-label">ROUTE DISTANCE</div><div class="metric-value">'+trafficDistanceLabel(result.distance)+'</div><div class="metric-foot">OpenStreetMap road network</div></div></div>'+(alternatives?'<div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>ALTERNATIVE</th><th>DISTANCE</th><th>ROUTING TIME</th></tr></thead><tbody>'+alternatives+'</tbody></table></div>':'')+'<p class="metric-foot">Route calculated '+escapeHTML(new Date(result.checkedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}))+' IST. Live congestion and past-event duration are not inferred from this route estimate.</p>';
  }

  function setTrafficLocationField(id,value){
    const element=$(id);
    if(element)element.textContent=value==null||String(value).trim()===''?'Not supplied':String(value);
  }
  function renderTrafficLocationDetails(){
    const item=state.trafficLocationDetails||{};
    setTrafficLocationField('trafficLocationLocality',item.locality||'Not detected');
    setTrafficLocationField('trafficLocationCity',item.city||'Not detected');
    setTrafficLocationField('trafficLocationDistrict',item.district||'Not supplied');
    setTrafficLocationField('trafficLocationState',item.state||'Not supplied');
    setTrafficLocationField('trafficLocationPostal',item.postalCode||'Not supplied');
    setTrafficLocationField('trafficLocationCountry',item.country||'Not supplied');
    setTrafficLocationField('trafficLocationLatitude',Number.isFinite(Number(state.location?.lat))?Number(state.location.lat).toFixed(6):'Not set');
    setTrafficLocationField('trafficLocationLongitude',Number.isFinite(Number(state.location?.lon))?Number(state.location.lon).toFixed(6):'Not set');
    setTrafficLocationField('trafficLocationAccuracy',state.locationAccuracyMeters==null?'Not supplied':'±'+Math.round(state.locationAccuracyMeters)+' m');
  }
  async function lookupTrafficAddress(lat,lon){
    const url='https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+encodeURIComponent(lat)+'&longitude='+encodeURIComponent(lon)+'&localityLanguage=en';
    const result=await getJSON(url);
    const admin=Array.isArray(result.localityInfo?.administrative)?result.localityInfo.administrative:[];
    const districtEntry=admin.find(item=>/district|county/i.test(String(item.adminLevelName||item.description||'')));
    const locality=result.locality||result.localityInfo?.informative?.[0]?.name||result.city||'Not supplied';
    const city=result.city||result.locality||'Not supplied';
    return {locality:locality,city:city,district:districtEntry?.name||result.locality||result.city||'Not supplied',
      state:result.principalSubdivision||'Not supplied',postalCode:result.postcode||'Not supplied',country:result.countryName||'Not supplied'};
  }
  async function applyTrafficLocation(lat,lon,accuracy){
    const latitude=Number(lat),longitude=Number(lon);
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude < -90||latitude > 90||longitude < -180||longitude > 180){
      throw new Error('The browser returned invalid location coordinates.');
    }
    state.locationAccuracyMeters=Number.isFinite(Number(accuracy))?Number(accuracy):null;
    let details;
    try{details=await lookupTrafficAddress(latitude,longitude);}
    catch(error){
      console.warn('Traffic location reverse lookup unavailable',error);
      details={locality:'Address lookup unavailable',city:'Not supplied',district:'Not supplied',state:'Not supplied',postalCode:'Not supplied',country:'Not supplied'};
    }
    state.trafficLocationDetails=details;
    const parts=[details.locality,details.city,details.state,details.country].filter(value=>value&&value!=='Not supplied');
    const name=[...new Set(parts)].join(', ')||'Selected GPS location';
    state.location={name:name,lat:latitude,lon:longitude};
    updateTopLocation();
    const query=$('locationQuery');if(query)query.value=latitude.toFixed(5)+', '+longitude.toFixed(5);
    const origin=$('trafficOrigin');if(origin)origin.value=latitude.toFixed(5)+', '+longitude.toFixed(5);
    renderTrafficLocationDetails();
    const locationStatus=$('trafficLocationStatus');
    if(locationStatus){locationStatus.textContent='LOCATION FILLED';locationStatus.className='status-pill';}
    addLocationMarker();
    if(state.trafficIndiaMap)state.trafficIndiaMap.setView([latitude,longitude],12);
    state.trafficContext=null;state.trafficHistory=null;state.trafficContextLocationKey=null;state.trafficHistoryError=null;
    state.trafficRouteResult=null;
    const routeOutput=$('trafficResult');
    if(routeOutput)routeOutput.innerHTML='<div class=\"info-strip\">Starting point filled from your current location. Enter a destination to calculate a route.</div>';
    await loadTrafficContext(true);
    return details;
  }
  function trafficCitySpeedColor(value){
    const speed=Number(value);
    if(!Number.isFinite(speed))return '#4c9db8';
    if(speed<10)return '#ed625b';
    if(speed<20)return '#f2ad39';
    return '#35c99a';
  }
  function trafficCongestionColor(feature){
    const properties=feature?.properties||{};
    let congestion=Number(properties.congestion);
    if(!Number.isFinite(congestion)){
      const speed=Number(properties.speed_kmph_now),freeFlow=Number(properties.free_flow_kmph);
      if(Number.isFinite(speed)&&Number.isFinite(freeFlow)&&freeFlow>0)congestion=1-speed/freeFlow;
    }
    if(!Number.isFinite(congestion))return '#4c9db8';
    if(congestion>=0.75)return '#ed625b';
    if(congestion>=0.5)return '#f2ad39';
    return '#35c99a';
  }
  function trafficFeaturePopup(feature,kind){
    const p=feature?.properties||{};
    if(kind==='speed'){
      const now=p.speed_kmph_now===null||p.speed_kmph_now===undefined||p.speed_kmph_now===''?NaN:Number(p.speed_kmph_now);
      const typical=p.speed_kmph_typical===null||p.speed_kmph_typical===undefined||p.speed_kmph_typical===''?NaN:Number(p.speed_kmph_typical);
      const buses=p.buses_last_hour===null||p.buses_last_hour===undefined||p.buses_last_hour===''?'Not supplied':num(p.buses_last_hour,0);
      return '<strong>'+escapeHTML((p.from_stop||'Road segment')+' → '+(p.to_stop||''))+'</strong><br>Observed bus speed: '+(Number.isFinite(now)?now.toFixed(1)+' km/h':'Not supplied')+'<br>Typical at this hour: '+(Number.isFinite(typical)?typical.toFixed(1)+' km/h':'Not supplied')+'<br>Buses in last hour: '+buses+'<br><small>Bus sample; not a direct measurement of all cars.</small>';
    }
    if(kind==='alert'){
      return '<strong>'+escapeHTML(p.type||'Police traffic alert')+'</strong><br>'+escapeHTML(p.place||p.text||'Published traffic advisory')+'<br>Started: '+escapeHTML(trafficTimeLabel(p.start))+'<br><small>Published alert; check source before relying on it.</small>';
    }
    return '<strong>'+escapeHTML(p.name||p.place||'Known congestion location')+'</strong><br>'+escapeHTML(p.corridor||p.police_station||'')+'<br>Historic jam share: '+(p.jam_share_pct==null?'Not supplied':num(p.jam_share_pct,0)+'%')+'<br><small>Historical pattern, not a live jam measurement.</small>';
  }
  function ensureTrafficIndiaMap(){
    const element=$('trafficIndiaMap');if(!element)return null;
    if(!window.L){element.innerHTML='<div class=\"info-strip warning-strip\">The interactive map library did not load. Reload the page to try again.</div>';return null;}
    if(state.trafficIndiaMap&&state.trafficIndiaMap.getContainer()!==element){
      try{state.trafficIndiaMap.remove();}catch(_){}
      state.trafficIndiaMap=null;state.trafficIndiaLayers=null;
    }
    if(!state.trafficIndiaMap){
      const map=L.map(element,{scrollWheelZoom:true,preferCanvas:true}).fitBounds([[6.3,68.0],[37.8,97.6]]);
      setTimeout(()=>{try{map.invalidateSize();map.fitBounds([[6.3,68.0],[37.8,97.6]]);}catch(error){console.warn('Traffic map resize retry failed',error);}},250);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,
        attribution:'&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a> contributors'}).addTo(map);
      state.trafficIndiaMap=map;
      state.trafficIndiaLayers={cities:L.layerGroup().addTo(map),local:L.layerGroup().addTo(map)};
      L.control.scale({imperial:false,metric:true,position:'bottomleft'}).addTo(map);
      map.whenReady(()=>map.invalidateSize());window.setTimeout(()=>map.invalidateSize(),100);
    }
    return state.trafficIndiaMap;
  }
  const TRAFFIC_INDIA_CITIES=[
    {id:'chennai',name:'Chennai',lat:13.0827,lon:80.2707},
    {id:'bengaluru',name:'Bengaluru',lat:12.9716,lon:77.5946},
    {id:'hyderabad',name:'Hyderabad',lat:17.3850,lon:78.4867},
    {id:'delhi',name:'Delhi',lat:28.6139,lon:77.2090},
    {id:'mumbai',name:'Mumbai region',lat:19.0760,lon:72.8777},
    {id:'pune',name:'Pune',lat:18.5204,lon:73.8567},
    {id:'ahmedabad',name:'Ahmedabad',lat:23.0225,lon:72.5714},
    {id:'chandigarh',name:'Chandigarh tricity',lat:30.7333,lon:76.7794},
    {id:'andhra-pradesh',name:'Andhra Pradesh · Vijayawada locator',lat:16.5062,lon:80.6480}
  ];
  async function loadIndiaTrafficOverview(force){
    if(!force&&state.trafficIndiaCityDataFetchedAt&&Date.now()-state.trafficIndiaCityDataFetchedAt<180000&&state.trafficIndiaCityData.length){
      renderTrafficIndiaMap();return;
    }
    const rows=await Promise.all(TRAFFIC_INDIA_CITIES.map(async city=>{
      try{return {city:city,data:await getJSON('https://api.reclaim.city/traffic/v1/'+encodeURIComponent(city.id)),error:null};}
      catch(error){return {city:city,data:null,error:error.message||'Traffic summary unavailable'};}
    }));
    state.trafficIndiaCityData=rows;state.trafficIndiaCityDataFetchedAt=Date.now();
    if(state.page==='Traffic Impact')renderTrafficIndiaMap();
  }
  function renderTrafficIndiaMap(){
    const map=ensureTrafficIndiaMap();if(!map||!state.trafficIndiaLayers)return;
    const cityLayer=state.trafficIndiaLayers.cities,localLayer=state.trafficIndiaLayers.local;
    cityLayer.clearLayers();localLayer.clearLayers();
    let citySummaries=0;
    (state.trafficIndiaCityData||[]).forEach(row=>{
      const city=row.city||{},data=row.data;if(!data)return;
      const speedRaw=data.city_median_kmph_now??data.summary?.city_median_kmph_now??data.median_speed_kmph;
      const speed=speedRaw==null?NaN:Number(speedRaw);
      const alertsRaw=data.active_alert_count??data.active_alerts??data.alerts_active??data.summary?.active_alert_count??data.alerts?.active_count;
      const alertValue=alertsRaw==null?NaN:Number(alertsRaw);
      if(!Number.isFinite(speed)&&!Number.isFinite(alertValue))return;
      citySummaries++;
      const marker=L.circleMarker([city.lat,city.lon],{radius:9,color:'#e8f5fc',weight:2,fillColor:trafficCitySpeedColor(speed),fillOpacity:.92});
      const speedText=Number.isFinite(speed)?speed.toFixed(1)+' km/h':'Not supplied';
      const alertText=Number.isFinite(alertValue)?String(alertValue):'Not supplied';
      const freshness=data.freshness||{},freshText=freshness.source_updated?trafficTimeLabel(freshness.source_updated):'Provider time not supplied';
      marker.bindPopup('<strong>'+escapeHTML(city.name)+'</strong><br>City median observed bus speed: '+speedText+'<br>Active police alerts: '+alertText+'<br>Provider update: '+escapeHTML(freshText)+'<br><small>Approximate city locator; sample does not represent every vehicle.</small>');
      marker.on('click',()=>map.setView([city.lat,city.lon],10));marker.addTo(cityLayer);
    });
    const lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    if(Number.isFinite(lat)&&Number.isFinite(lon)){
      L.circleMarker([lat,lon],{radius:9,color:'#ffffff',weight:2,fillColor:'#27c6e6',fillOpacity:1})
        .bindPopup('<strong>Your selected location</strong><br>'+escapeHTML(state.location.name||'Selected point')+'<br>'+lat.toFixed(5)+', '+lon.toFixed(5)).addTo(localLayer);
    }
    const key=Number.isFinite(lat)&&Number.isFinite(lon)?lat.toFixed(5)+','+lon.toFixed(5):'';
    const localData=state.trafficContext&&state.trafficContextLocationKey===key?state.trafficContext:null;
    if(localData){
      const speeds=trafficFeatureList(localData.speeds).filter(feature=>feature&&feature.geometry);
      const alerts=trafficFeatureList(localData.alerts).filter(feature=>feature&&feature.geometry);
      const hotspots=trafficFeatureList(localData.hotspots).filter(feature=>feature&&feature.geometry);
      if(speeds.length)L.geoJSON({type:'FeatureCollection',features:speeds},{
        style:feature=>({color:trafficCongestionColor(feature),weight:5,opacity:.9}),
        pointToLayer:(feature,point)=>L.circleMarker(point,{radius:5,color:trafficCongestionColor(feature),weight:2,fillOpacity:.9}),
        onEachFeature:(feature,layer)=>layer.bindPopup(trafficFeaturePopup(feature,'speed'))
      }).addTo(localLayer);
      if(alerts.length)L.geoJSON({type:'FeatureCollection',features:alerts},{
        style:{color:'#ed625b',weight:5,opacity:.95,dashArray:'5 4'},
        pointToLayer:(feature,point)=>L.circleMarker(point,{radius:7,color:'#ffffff',weight:2,fillColor:'#ed625b',fillOpacity:1}),
        onEachFeature:(feature,layer)=>layer.bindPopup(trafficFeaturePopup(feature,'alert'))
      }).addTo(localLayer);
      if(hotspots.length)L.geoJSON({type:'FeatureCollection',features:hotspots},{
        style:{color:'#a78bfa',weight:4,opacity:.8,dashArray:'3 4'},
        pointToLayer:(feature,point)=>L.circleMarker(point,{radius:6,color:'#ffffff',weight:1,fillColor:'#a78bfa',fillOpacity:.9}),
        onEachFeature:(feature,layer)=>layer.bindPopup(trafficFeaturePopup(feature,'hotspot'))
      }).addTo(localLayer);
    }
    const note=$('trafficIndiaMapNote');
    if(note){
      const localSpeeds=localData?trafficFeatureList(localData.speeds).length:0;
      const localAlerts=localData?trafficFeatureList(localData.alerts).length:0;
      const availableCities=(state.trafficIndiaCityData||[]).length;
      note.textContent=citySummaries+' / '+availableCities+' city traffic summaries currently report usable metrics. Nearby layers: '+localSpeeds+' observed bus-road segments and '+localAlerts+' published alerts around the selected point. City markers are approximate locators; bus speeds are samples, not all-car traffic.';
    }
    window.setTimeout(()=>map.invalidateSize(),80);
  }

  async function resolveTrafficPoint(value){
    const textValue=String(value||'').trim(),match=textValue.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if(match){const lat=Number(match[1]),lon=Number(match[2]);if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180)throw new Error('Coordinates are outside valid latitude / longitude ranges.');return {lat:lat,lon:lon,name:textValue};}
    const data=await getJSON('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(textValue)+'&count=1&language=en&format=json'),place=data.results&&data.results[0];
    if(!place)throw new Error('Destination not found. Try a more specific place name or enter latitude, longitude.');
    return {lat:Number(place.latitude),lon:Number(place.longitude),name:[place.name,place.admin1,place.country].filter(Boolean).join(', ')};
  }
  async function loadTrafficContext(force){
    const output=$('trafficLiveContent');if(!output||state.page!=='Traffic Impact'||state.trafficContextLoading)return;
    const key=Number(state.location.lat).toFixed(5)+','+Number(state.location.lon).toFixed(5);
    if(!force&&state.trafficContext&&state.trafficContextLocationKey===key){renderTrafficContext();return;}
    state.trafficContextLoading=true;state.trafficContextError=null;output.innerHTML='<div class="info-strip">Checking public traffic alerts and bus-speed observations near '+escapeHTML(key)+'…</div>';
    const status=$('trafficProviderStatus');if(status){status.textContent='FETCHING PUBLIC OBSERVATIONS';status.className='status-pill warn';}
    try{
      const data=await getJSON('https://api.reclaim.city/traffic/v1/near?lat='+encodeURIComponent(state.location.lat)+'&lon='+encodeURIComponent(state.location.lon)+'&radius=5000');
      if(!data||data.error)throw new Error(data&&data.error||'Traffic service returned an empty response.');
      if(state.page!=='Traffic Impact'||key!==Number(state.location.lat).toFixed(5)+','+Number(state.location.lon).toFixed(5))return;
      state.trafficContext=data;state.trafficContextLocationKey=key;state.trafficFetchedAt=new Date().toISOString();state.trafficContextError=null;renderTrafficContext();
      if(data.city)loadTrafficAlertHistory(data.city,key).catch(error=>{state.trafficHistoryError=error.message||'Historical traffic alerts unavailable';renderTrafficHistory();});
      if(status){status.textContent='PUBLIC TRAFFIC DATA CONNECTED';status.className='status-pill';}
    }catch(error){state.trafficContextError=error.message||'Public traffic data unavailable.';output.innerHTML='<div class="info-strip warning-strip">'+escapeHTML(state.trafficContextError)+'<br>Traffic information may not be published for this city or area. The route planner can still work separately.</div>';if(status){status.textContent='TRAFFIC DATA UNAVAILABLE';status.className='status-pill off';}}
    finally{state.trafficContextLoading=false;}
  }
  function renderTrafficContext(){
    const output=$('trafficLiveContent'),data=state.trafficContext;if(!output||!data)return;
    const alerts=trafficFeatureList(data.alerts),speeds=trafficFeatureList(data.speeds).slice().sort((a,b)=>Number((b.properties||{}).congestion||0)-Number((a.properties||{}).congestion||0)),hotspots=trafficFeatureList(data.hotspots);
    const city=escapeHTML(data.city||'Coverage area not supplied');
    const medianSpeed=data.city_median_kmph_now===null||data.city_median_kmph_now===undefined||data.city_median_kmph_now===''?NaN:Number(data.city_median_kmph_now);
    const metrics='<div class="traffic-result-grid"><div class="metric-card"><div class="metric-label">CITY / NETWORK</div><div class="metric-value traffic-small-value">'+city+'</div><div class="metric-foot">Traffic feed matched to selected point</div></div><div class="metric-card"><div class="metric-label">NEARBY ACTIVE ALERTS</div><div class="metric-value">'+alerts.length+'</div><div class="metric-foot">Police-published events in returned radius</div></div><div class="metric-card"><div class="metric-label">OBSERVED BUS ROAD SEGMENTS</div><div class="metric-value">'+speeds.length+'</div><div class="metric-foot">Speed sample from public buses</div></div><div class="metric-card"><div class="metric-label">CITY MEDIAN BUS SPEED</div><div class="metric-value">'+(Number.isFinite(medianSpeed)?medianSpeed.toFixed(1)+' km/h':'—')+'</div><div class="metric-foot">Last-hour bus observations</div></div></div>';
    const alertRows=alerts.slice(0,12).map(feature=>{const p=feature.properties||{},source=p.source_url?'<a href="'+escapeHTML(p.source_url)+'" target="_blank" rel="noopener noreferrer">Source</a>':'—';return '<tr><td>'+escapeHTML(p.type||'alert')+'</td><td>'+escapeHTML(p.place||p.text||'Location not described')+'</td><td>'+trafficTimeLabel(p.start)+'</td><td>'+source+'</td></tr>';}).join('')||'<tr><td colspan="4" class="empty-cell">No current police alert was returned in this radius. This does not mean all roads are clear.</td></tr>';
    const speedRows=speeds.slice(0,12).map(feature=>{const p=feature.properties||{},now=p.speed_kmph_now===null||p.speed_kmph_now===undefined||p.speed_kmph_now===''?NaN:Number(p.speed_kmph_now),typical=p.speed_kmph_typical===null||p.speed_kmph_typical===undefined||p.speed_kmph_typical===''?NaN:Number(p.speed_kmph_typical),busCount=p.buses_last_hour===null||p.buses_last_hour===undefined||p.buses_last_hour===''?'—':num(p.buses_last_hour,0),change=Number.isFinite(now)&&Number.isFinite(typical)&&typical>0?Math.round((1-now/typical)*100):null;return '<tr><td>'+escapeHTML((p.from_stop||'Road segment')+' → '+(p.to_stop||''))+'</td><td>'+(Number.isFinite(now)?now.toFixed(1)+' km/h':'—')+'</td><td>'+(Number.isFinite(typical)?typical.toFixed(1)+' km/h':'—')+'</td><td>'+(change===null?'—':(change>0?change+'% slower':Math.abs(change)+'% faster'))+'</td><td>'+busCount+'</td><td>'+trafficDistanceLabel(p.distance_m)+'</td></tr>';}).join('')||'<tr><td colspan="6" class="empty-cell">No measured bus road segment was returned near this point. Bus-speed coverage is not available on every road.</td></tr>';
    const hotspotRows=hotspots.slice(0,10).map(feature=>{const p=feature.properties||{};return '<tr><td>'+escapeHTML(p.name||p.place||'Congestion location')+'</td><td>'+escapeHTML(p.corridor||p.police_station||'—')+'</td><td>'+(p.jam_share_pct==null?'—':num(p.jam_share_pct,0)+'%')+'</td><td>'+trafficDistanceLabel(p.distance_m)+'</td></tr>';}).join('');
    const fresh=data.freshness||{},updated=fresh.source_updated?trafficTimeLabel(fresh.source_updated):'Provider update time not supplied';
    output.innerHTML=metrics+'<section class="content-card" style="margin-top:12px"><h3>POLICE ALERTS NEAR THIS LOCATION</h3><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>TYPE</th><th>PLACE / DESCRIPTION</th><th>STARTED</th><th>REFERENCE</th></tr></thead><tbody>'+alertRows+'</tbody></table></div></section><section class="content-card" style="margin-top:12px"><h3>OBSERVED BUS SPEEDS · LAST HOUR</h3><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>ROAD / STOPS</th><th>NOW</th><th>TYPICAL</th><th>CHANGE</th><th>BUSES</th><th>DISTANCE</th></tr></thead><tbody>'+speedRows+'</tbody></table></div><p class="metric-foot">Typical speed is the feed normal speed for the same road at this hour. It is not a car-speed measurement. A small bus sample can be noisy.</p></section>'+(hotspotRows?'<section class="content-card" style="margin-top:12px"><h3>KNOWN CONGESTION LOCATIONS</h3><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>LOCATION</th><th>CORRIDOR / STATION</th><th>HISTORIC JAM SHARE</th><th>DISTANCE</th></tr></thead><tbody>'+hotspotRows+'</tbody></table></div></section>':'')+'<p class="metric-foot">Traffic feed last updated: '+escapeHTML(updated)+'. The provider may return its last successful cached snapshot if a refresh fails.</p>';
    renderTrafficIndiaMap();
  }
  async function loadTrafficAlertHistory(city,key){
    const output=$('trafficHistoryContent');if(!output||!city)return;
    output.innerHTML='<div class="info-strip">Loading published traffic-history records near this point…</div>';
    const today=new Date(),sinceDate=new Date(today.getTime()-180*86400000).toISOString().slice(0,10),untilDate=today.toISOString().slice(0,10);
    const params=new URLSearchParams({lat:String(state.location.lat),lon:String(state.location.lon),radius:'2500',since:sinceDate,until:untilDate,limit:'100',type:'waterlogging,congestion,breakdown,accident,closure,diversion,tree_fall,event'});
    const data=await getJSON('https://api.reclaim.city/traffic/v1/'+encodeURIComponent(city)+'/alerts/history?'+params.toString());
    if(!data||data.error)throw new Error(data&&data.error||'Historical traffic service returned no records.');
    if(key!==Number(state.location.lat).toFixed(5)+','+Number(state.location.lon).toFixed(5))return;
    state.trafficHistory=data;state.trafficHistoryError=null;renderTrafficHistory();
  }
  function renderTrafficHistory(){
    const output=$('trafficHistoryContent'),status=$('trafficHistoryStatus'),data=state.trafficHistory;if(!output)return;
    if(state.trafficHistoryError){output.innerHTML='<div class="info-strip warning-strip">'+escapeHTML(state.trafficHistoryError)+' Historical source coverage varies by city.</div>';if(status){status.textContent='HISTORY UNAVAILABLE';status.className='status-pill off';}return;}
    if(!data)return;
    const features=trafficFeatureList(data.features);
    const rows=features.slice(0,100).map(feature=>{const p=feature.properties||{},start=Number(p.start),end=Number(p.end),hours=Number.isFinite(start)&&Number.isFinite(end)&&end>=start?(end-start)/3600:null,ref=p.source_url?'<a href="'+escapeHTML(p.source_url)+'" target="_blank" rel="noopener noreferrer">Source</a>':'—';return '<tr><td>'+trafficTimeLabel(p.start)+'</td><td>'+escapeHTML(p.type||'alert')+'</td><td>'+escapeHTML(p.place||p.text||'Published traffic advisory')+'</td><td>'+(hours===null?'—':hours.toFixed(1)+' h')+'</td><td>'+ref+'</td></tr>';}).join('')||'<tr><td colspan="5" class="empty-cell">No geolocated alert-history records were returned near this point for the available period.</td></tr>';
    const fresh=data.freshness||{},when=fresh.source_updated?trafficTimeLabel(fresh.source_updated):'provider update time not supplied';
    output.innerHTML='<p class="metric-foot">'+num(data.count??features.length,0)+' published alert records returned · '+escapeHTML(data.city||'')+' · '+escapeHTML(data.since||'last 180 days')+' to '+escapeHTML(data.until||'today')+'</p><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>STARTED</th><th>TYPE</th><th>PLACE / DESCRIPTION</th><th>PUBLISHED / EXPECTED WINDOW</th><th>REFERENCE</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="metric-foot">Duration is calculated from alert start/end timestamps. An end time can be an expected clearing time, not a verified measured traffic-jam duration. Source updated: '+escapeHTML(when)+'.</p>';
    if(status){status.textContent=features.length+' RECORDS RETURNED';status.className='status-pill';}
  }
  function bindTrafficPageEvents(){
    const origin=$('trafficOrigin');
    const updateMapsLink=()=>{const destination=$('trafficDestination')?.value?.trim()||'',from=origin?.value?.trim()||'',params=new URLSearchParams({api:'1',travelmode:'driving'});if(from)params.set('origin',from);if(destination)params.set('destination',destination);const link=$('trafficOpenGoogleMaps');if(link)link.href='https://www.google.com/maps/dir/?'+params.toString();};
    ['trafficOrigin','trafficDestination'].forEach(id=>$(id)?.addEventListener('input',updateMapsLink));updateMapsLink();
    renderTrafficLocationDetails();
    ensureTrafficIndiaMap();
    $('trafficIndiaOverview')?.addEventListener('click',()=>{const map=ensureTrafficIndiaMap();if(map)map.fitBounds([[6.3,68.0],[37.8,97.6]]);});
    $('trafficMapFocusLocation')?.addEventListener('click',()=>{const map=ensureTrafficIndiaMap();if(map&&Number.isFinite(Number(state.location.lat))&&Number.isFinite(Number(state.location.lon)))map.setView([Number(state.location.lat),Number(state.location.lon)],12);});
    loadIndiaTrafficOverview(false).catch(error=>{const note=$('trafficIndiaMapNote');if(note)note.textContent='India-wide city summaries could not be loaded: '+(error.message||'provider unavailable')+'. Nearby traffic may still load separately.';});
    $('trafficUseSelectedPoint')?.addEventListener('click',async()=>{try{await applyTrafficLocation(state.location.lat,state.location.lon,state.locationAccuracyMeters);updateMapsLink();statusToast('Selected FORECASTRA map point filled into the location fields.');}catch(error){statusToast(error.message||'Could not use the selected map point.',true);}});
    $('trafficUseCurrentLocation')?.addEventListener('click',()=>{
      const button=$('trafficUseCurrentLocation');if(!navigator.geolocation){statusToast('This browser does not support location access.',true);return;}if(button){button.disabled=true;button.textContent='Requesting permission…';}
      navigator.geolocation.getCurrentPosition(async position=>{
        try{await applyTrafficLocation(position.coords.latitude,position.coords.longitude,position.coords.accuracy);updateMapsLink();statusToast('Location fields filled. The India map is updating with nearby traffic data.');}
        catch(error){statusToast(error.message||'Could not apply the current location.',true);}
        finally{if(button){button.disabled=false;button.textContent='Use my location';}}
      },error=>{if(button){button.disabled=false;button.textContent='Use my location';}statusToast(error.code===1?'Location permission was denied. Enter the starting point manually.':'Current browser location is unavailable.',true);},{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
    });
    $('refreshTrafficContext')?.addEventListener('click',()=>loadTrafficContext(true));
    $('trafficRouteForm')?.addEventListener('submit',async event=>{
      event.preventDefault();const originValue=$('trafficOrigin')?.value?.trim()||'',destinationValue=$('trafficDestination')?.value?.trim()||'',output=$('trafficResult'),button=$('trafficCalculate');
      if(!originValue||!destinationValue){statusToast('Enter a starting point and destination.',true);return;}if(button){button.disabled=true;button.textContent='Resolving route…';}if(output)output.innerHTML='<div class="info-strip">Resolving the two locations and calculating an OpenStreetMap route…</div>';
      try{const [from,to]=await Promise.all([resolveTrafficPoint(originValue),resolveTrafficPoint(destinationValue)]),coords=from.lon+','+from.lat+';'+to.lon+','+to.lat,url='https://router.project-osrm.org/route/v1/driving/'+coords+'?overview=false&alternatives=2&steps=false',response=await getJSON(url);if(response.code!=='Ok'||!Array.isArray(response.routes)||!response.routes.length)throw new Error(response.message||'The routing service did not find a route.');const best=response.routes[0];state.trafficRouteResult={ok:true,distance:best.distance,duration:best.duration,alternatives:response.routes.slice(1).map(route=>({distance:route.distance,duration:route.duration})),checkedAt:new Date().toISOString(),origin:from,destination:to};if(output)output.innerHTML=trafficRouteResultMarkup(state.trafficRouteResult);}
      catch(error){if(output)output.innerHTML='<div class="info-strip warning-strip">'+escapeHTML(error.message||'Route calculation failed.')+'</div>';}
      finally{if(button){button.disabled=false;button.textContent='Calculate route';}updateMapsLink();}
    });
    const logForm=$('trafficObservationForm');
    if(logForm){
      const dateInput=$('trafficObservationDate');if(dateInput&&!dateInput.value){const now=new Date(),local=new Date(now.getTime()-now.getTimezoneOffset()*60000);dateInput.value=local.toISOString().slice(0,16);}
      logForm.addEventListener('submit',event=>{event.preventDefault();if(!$('trafficObservationConsent')?.checked){statusToast('Confirm local-only storage before saving this observation.',true);return;}const route=$('trafficObservationRoute')?.value?.trim()||'',minutes=Number($('trafficObservationMinutes')?.value),observedValue=$('trafficObservationDate')?.value||'';if(!route||!Number.isFinite(minutes)||minutes<1||minutes>1440||!observedValue){statusToast('Enter a route label, valid journey minutes and observation date.',true);return;}const observations=getManualTrafficObservations();observations.unshift({route:route.slice(0,100),minutes:minutes,context:$('trafficObservationContext')?.value||'Not stated',observedAt:observedValue.replace('T',' ')});try{localStorage.setItem('forecastraManualTrafficObservations',JSON.stringify(observations.slice(0,50)));logForm.reset();const now=new Date(),local=new Date(now.getTime()-now.getTimezoneOffset()*60000);if($('trafficObservationDate'))$('trafficObservationDate').value=local.toISOString().slice(0,16);renderManualTrafficObservations();statusToast('Manual journey observation saved in this browser only.');}catch(error){statusToast('Could not save the manual observation in this browser.',true);}});
      $('clearTrafficObservations')?.addEventListener('click',()=>{if(!getManualTrafficObservations().length){statusToast('There are no manual observations to clear.');return;}if(!window.confirm('Clear all manually entered traffic observations stored in this browser?'))return;localStorage.removeItem('forecastraManualTrafficObservations');renderManualTrafficObservations();statusToast('Manual traffic log cleared from this browser.');});
      renderManualTrafficObservations();
    }
  }

  function weatherPage() {
    const daily = state.weather?.daily;
    const horizon = [7,14].includes(Number(state.settings.forecastDays)) ? Number(state.settings.forecastDays) : 7;
    const forecastIndices = dailyForecastIndices(daily,horizon);
    const rows = forecastIndices.map(i => '<tr><td>' + formatDateOnly(daily.time[i], languageLocale(), {weekday:'short',day:'numeric',month:'short'}) + '</td><td>' + weatherDescription(daily.weather_code?.[i]) + '</td><td>' + num(daily.temperature_2m_min?.[i]) + '° / ' + num(daily.temperature_2m_max?.[i]) + '°</td><td>' + num(daily.precipitation_sum?.[i]) + ' mm</td><td>' + num(daily.precipitation_probability_max?.[i],0) + '%</td><td>' + num(daily.wind_speed_10m_max?.[i]) + ' km/h</td></tr>').join('') || '<tr><td colspan="6" class="empty-cell">Forecast data not loaded.</td></tr>';
    const c = currentData();
    const timezone = state.weather?.timezone_abbreviation || state.weather?.timezone || 'provider timezone unavailable';
    const retrieved = state.weatherFetchedAt ? new Intl.DateTimeFormat(languageLocale(),{timeZone:selectedTimeZone(),dateStyle:'medium',timeStyle:'short'}).format(new Date(state.weatherFetchedAt)) : 'Not retrieved';
    const horizonControl = `<div class="forecast-toolbar"><div class="forecast-horizon-control" role="group" aria-label="Forecast horizon">
      <button type="button" data-forecast-days="7" class="${horizon===7?'active':''}" aria-pressed="${horizon===7}">7 days</button>
      <button type="button" data-forecast-days="14" class="${horizon===14?'active':''}" aria-pressed="${horizon===14}">14 days</button>
    </div><button class="secondary-btn" id="refreshWeatherForecast">↻ Refresh forecast</button></div>`;
    const forecastGraphs = [
      panel('TEMPERATURE RANGE', `${horizon}-day daily minimum and maximum · °C`, `<div class="chart-box"><canvas id="forecastOutlookChart" aria-label="${horizon}-day minimum and maximum temperature forecast"></canvas></div>`),
      panel('DAILY RAINFALL', `${horizon}-day forecast accumulation · mm/day`, '<div class="chart-box"><canvas id="forecastRainChart" aria-label="Daily rainfall forecast"></canvas></div>'),
      panel('RAIN PROBABILITY', 'Maximum daily precipitation probability · percent', '<div class="chart-box"><canvas id="forecastProbabilityChart" aria-label="Daily precipitation probability forecast"></canvas></div>'),
      panel('MAXIMUM WIND', 'Daily maximum wind speed · km/h', '<div class="chart-box"><canvas id="forecastWindChart" aria-label="Daily maximum wind forecast"></canvas></div>')
    ].join('');
    return pageHeading('Weather','Live conditions and a selectable 7- or 14-day Open-Meteo forecast for the selected location.',horizonControl)
      + weatherInsightsMarkup('weather')
      + `<div class="forecast-context-strip">
        <div><span>SELECTED LOCATION</span><strong>${escapeHTML(state.location.name)}</strong></div>
        <div><span>MODEL TIME ZONE</span><strong>${escapeHTML(timezone)}</strong></div>
        <div><span>DATA RETRIEVED</span><strong>${escapeHTML(retrieved)}</strong></div>
        <div><span>FORECAST HORIZON</span><strong>${horizon} days · ${forecastIndices.length} dates available</strong></div>
      </div>`
      + officialForecastWarningsMarkup()
      + '<div class="metric-grid">' + metric('TEMPERATURE',num(c?.temperature_2m),'°C',weatherDescription(c?.weather_code)) + metric('FEELS LIKE',num(c?.apparent_temperature),'°C','Apparent temperature') + metric('HUMIDITY',num(c?.relative_humidity_2m,0),'%','Relative humidity') + metric('WIND',num(c?.wind_speed_10m),'km/h','10 m wind') + '</div>'
      + '<div class="two-col">' + panel('HOURLY TEMPERATURE & WIND','Recent model context and near-term forecast · separate °C and km/h axes','<div class="chart-box"><canvas id="weatherChart"></canvas></div>') + panel('CURRENT CONDITIONS','Current model-grid estimate','<div class="coverage"><div class="list-row"><span>Condition</span><strong>' + weatherDescription(c?.weather_code) + '</strong></div><div class="list-row"><span>Model-valid time</span><strong>' + escapeHTML(c?.time || 'Not supplied') + '</strong></div><div class="list-row"><span>Timezone</span><strong>' + escapeHTML(timezone) + '</strong></div><div class="list-row"><span>Pressure</span><strong>' + num(c?.pressure_msl,0) + ' hPa</strong></div><div class="list-row"><span>Cloud cover</span><strong>' + num(c?.cloud_cover,0) + '%</strong></div><div class="list-row"><span>Precipitation</span><strong>' + num(c?.precipitation) + ' mm</strong></div><div class="list-row"><span>Wind direction</span><strong>' + num(c?.wind_direction_10m,0) + '°</strong></div></div>') + '</div>'
      + '<div class="two-col forecast-graph-grid">' + forecastGraphs + '</div>'
      + `<div class="content-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h3>${horizon}-DAY FORECAST VALUES</h3><p class="metric-foot">Dates are filtered from the provider's local calendar so the two contextual past days are not mislabelled as future forecasts. Values are modelled grid output, not station measurements.</p></div></div><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>DATE</th><th>CONDITION</th><th>MIN / MAX</th><th>PRECIPITATION</th><th>RAIN CHANCE</th><th>MAX WIND</th></tr></thead><tbody>${rows}</tbody></table></div></div>`
      + forecastArchivePanel()
      + weatherProviderCrossCheckPanel()
      + '<div class="forecast-lead-note"><strong>INTERPRETING THE OUTLOOK</strong><span>Longer lead times are more uncertain. The 14-day view is an extended model outlook, not a guarantee; local conditions can differ from grid estimates. Check the latest official forecast and warnings before making safety decisions.</span></div>';
  }
  function weatherProviderCrossCheckPanel(){
    const checked=state.weatherSourcesFetchedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(state.weatherSourcesFetchedAt)):'Not tested in this session';
    return '<section class="content-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h3>INDEPENDENT CURRENT-WEATHER SOURCES</h3><p class="metric-foot">Optional provider estimates for the same coordinates. These checks confirm connectivity and current-condition responses only; they do not establish forecast accuracy or station ground truth.</p></div><button class="secondary-btn" id="refreshWeatherProviders">↻ Test providers</button></div><div class="overview-provider-grid" style="margin-top:12px"><article class="overview-provider-card"><div class="overview-provider-header"><span>OPTIONAL CURRENT CONDITIONS</span><span class="overview-provider-mark">REFERENCE ONLY</span></div><div class="overview-provider-provider">WeatherAPI.com</div><div id="forecastProviderWeatherApi" class="overview-provider-state">Not tested. Configure WEATHERAPI_KEY in Supabase Edge Function secrets to enable this source.</div></article><article class="overview-provider-card"><div class="overview-provider-header"><span>OPTIONAL CURRENT CONDITIONS</span><span class="overview-provider-mark">REFERENCE ONLY</span></div><div class="overview-provider-provider">OpenWeather</div><div id="forecastProviderOpenWeather" class="overview-provider-state">Not tested. Configure OPENWEATHER_API_KEY in Supabase Edge Function secrets to enable this source.</div></article></div><p class="metric-foot" style="margin-top:10px">Last provider check: '+escapeHTML(checked)+'. Open-Meteo remains the primary forecast-grid source. Differences can reflect model, sensor, timing and interpolation methods.</p></section>';
  }

  function forecastArchivePanel(){
    const a=state.forecastArchive;
    const loading=state.forecastArchiveLoading;
    const error=state.forecastArchiveError;
    const status=a?.archiveStatus==='captured'?'New forecast vintage saved':a?.archiveStatus==='already_captured'?'Current six-hour vintage already stored':loading?'Saving forecast vintage…':error?'Archive unavailable':'Waiting for archive check';
    const observation=a?.observationStatus==='captured_provider_current_conditions'?'Provider current conditions captured':a?.observationStatus==='recent_observation_reused'?'Recent provider reference reused':a?.observationStatus==='not_configured'?'Independent reference not configured':a?.observationStatus==='unavailable'?'Provider reference unavailable':a?.observationStatus==='rate_limited'?'Provider request rate-limited':'Not checked';
    const count=a?.recordsWritten??0;
    const checks=a?.verifiedPairsAdded??0;
    const refreshed=a?.retrievedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(a.retrievedAt)):'Not yet captured';
    return `<section class="content-card forecast-archive-card" style="margin-top:14px">
      <div class="api-diagnostics-head"><div><h3>FORECAST EVIDENCE ARCHIVE</h3><p class="metric-foot">A separate server-side record of hourly forecast vintages for later evaluation.</p></div><button class="secondary-btn" id="refreshForecastArchive" ${loading?'disabled':''}>↻ Check archive</button></div>
      <div class="forecast-archive-grid">
        <div><span>ARCHIVE STATUS</span><strong>${escapeHTML(status)}</strong></div>
        <div><span>HOURLY RECORDS</span><strong>${count?escapeHTML(String(count)):'—'} / 48</strong></div>
        <div><span>INDEPENDENT REFERENCE</span><strong>${escapeHTML(observation)}</strong></div>
        <div><span>NEW MATCHED CHECKS</span><strong>${escapeHTML(String(checks))}</strong></div>
      </div>
      <p class="metric-foot">Latest archive check: ${escapeHTML(refreshed)}. ${escapeHTML(a?.observationNote||'Forecast snapshots are stored separately from observations.')}</p>
      ${error?'<div class="info-strip warning-strip">'+escapeHTML(error)+'</div>':''}
      <div class="forecast-archive-caution">Accuracy scores are deliberately withheld until independent, time-matched reference records exist. WeatherAPI current conditions are a cross-provider reference, not a verified station network. Missing observations are not counted as zero error.</div>
    </section>`;
  }
  function rainfallPage() {
    const daily = state.weather?.daily;
    const todayIndex = currentDailyIndex(daily);
    const todayTotal = todayIndex >= 0 ? (daily?.rain_sum?.[todayIndex] ?? daily?.precipitation_sum?.[todayIndex] ?? null) : null;
    const todayChance = todayIndex >= 0 ? daily?.precipitation_probability_max?.[todayIndex] : null;
    return pageHeading('Rainfall','Rain-only hourly accumulations and daily totals for the selected location')
      + weatherInsightsMarkup('rainfall')
      + '<div class="metric-grid">' + metric('CURRENT-HOUR RAIN',num(currentOrDash('rain')),'mm','Model estimate · current interval, not a gauge reading') + metric('TODAY RAIN TOTAL',num(todayTotal),'mm','Daily rain-only forecast for local today') + metric('NEXT 72 HOURS',num(state.alertMetrics.nextRain),'mm','Forecast accumulation from now') + metric('RAIN CHANCE',num(todayChance,0),'%','Maximum daily forecast probability') + '</div>'
      + '<div class="two-col">' + panel('HOURLY RAINFALL','preceding-hour total · mm · recent 12 hours and next 48 hours','<div class="chart-box"><canvas id="rainHourChart"></canvas></div>') + panel('DAILY RAINFALL','rain-only total · mm/day · today and next six days','<div class="chart-box"><canvas id="rainDayChart"></canvas></div>') + '</div>'
      + '<div class="info-strip" style="margin-top:13px">Rainfall values are forecast-grid estimates, not local rain-gauge readings. Hourly bars show the preceding-hour total; daily bars show the full local-day total. Rainfall can vary substantially over short distances.</div>';
  }
  function floodPage() {
    const a=state.alertMetrics;
    const scoreReady=a.floodScreeningScore!==null&&Number.isFinite(a.floodScreeningScore);
    const screeningCards=[
      metric('MAX RECENT 24 H RAIN',a.pastRain===null?'INCOMPLETE':num(a.pastRain),'mm','Previous 24 h · gridded estimate'),
      metric('MAX FORECAST 24 H RAIN',a.forecast24MaxRain===null?'INCOMPLETE':num(a.forecast24MaxRain),'mm','Highest rolling 24 h total in next 72 h'),
      metric('PEAK FORECAST HOUR',a.peakForecastHourly===null?'INCOMPLETE':num(a.peakForecastHourly),'mm/h','Largest hourly amount in next 72 h'),
      metric('ANTECEDENT 72 H RAIN',a.antecedent72Rain===null?'INCOMPLETE':num(a.antecedent72Rain),'mm','Previous 72 h · context, not separately weighted'),
      metric('SOIL MOISTURE · 0–7 CM',a.soilMoistureTop===null?'—':num(a.soilMoistureTop,3),'m³/m³','Modelled soil wetness · context only'),
      metric('SOIL MOISTURE · 7–28 CM',a.soilMoistureSub===null?'—':num(a.soilMoistureSub,3),'m³/m³','Modelled soil wetness · context only')
    ].join('');
    const screeningPanel=
      '<section class="content-card" style="margin:14px 0">'+
      '<div class="api-diagnostics-head"><div><h2>PRELIMINARY FLOOD SCREENING INDEX</h2><p>Rainfall-trigger screening only · selected coordinate · 0–100 heuristic scale</p></div>'+
      '<div style="text-align:right"><div class="metric-value" style="font-size:30px">'+(scoreReady?num(a.floodScreeningScore,0)+'/100':'—')+'</div><div class="metric-foot">'+(scoreReady?escapeHTML(a.floodScreeningClass):'INCOMPLETE INPUTS')+'</div></div></div>'+
      '<div class="metric-grid">'+screeningCards+'</div>'+
      '<div class="coverage" style="margin-top:12px"><div class="list-row"><span>24-hour rainfall component · 75% weight</span><strong>'+(a.rainfall24Score===null?'Unavailable':num(a.rainfall24Score,0)+'/100')+'</strong></div>'+
      '<div class="list-row"><span>Hourly rainfall-burst component · 25% weight</span><strong>'+(a.hourlyBurstScore===null?'Unavailable':num(a.hourlyBurstScore,0)+'/100')+'</strong></div></div>'+
      '<div class="info-strip warning-strip" style="margin-top:12px"><strong>Interpretation:</strong> '+
      (scoreReady?'This is a preliminary rainfall-trigger index, not a 0–100% flood probability. The class bands and weighted formula are experimental and have not been calibrated against held-out flood observations.':'A score is withheld because one or more complete rainfall windows are missing. Missing data are never treated as zero.')+
      ' The index does not estimate flood depth or street-level inundation and does not yet include catchment routing, local drainage capacity, calibrated terrain susceptibility, river danger levels or coastal tide/surge. Do not use it to make safety decisions.</div>'+
      '<p class="metric-foot" style="margin-top:10px">Rainfall references: IMD 24-hour rainfall categories and hourly spell-intensity bands. These are weather-intensity references, not flood thresholds. '+
      '<a href="https://mausam.imd.gov.in/imd_latest/contents/pdf/forecasting_sop.pdf" target="_blank" rel="noreferrer">IMD forecasting SOP ↗</a> · '+
      '<a href="https://open-meteo.com/en/docs" target="_blank" rel="noreferrer">Open-Meteo variable documentation ↗</a></p></section>';
    const coverageText=(coverage)=>coverage?String(coverage.valid)+'/'+String(coverage.expected)+' valid hours':'coverage not reported';
    const missing=[a.pastRain===null?'complete previous 24-hour precipitation':null,a.nextRain===null?'complete next 72-hour forecast precipitation':null,a.maxWind===null?'complete next 120-hour wind series':null].filter(Boolean);
    return `${pageHeading('Flood Intelligence','Preliminary rainfall-driven flood screening · not a calibrated inundation model')}
      <div class="info-strip warning-strip"><strong>Important:</strong> The index below screens rainfall pressure at the selected weather-grid coordinate. Open-Meteo supplies gridded model estimates and forecasts, not local rain-gauge measurements. The index is not a flood probability, flood depth, street-level inundation map or local safety determination. Elevation remains geographic context and is not used in this first score.</div>
      ${screeningPanel}
      <div class="metric-grid">${metric('PREVIOUS 24 H GRID RAIN',a.pastRain===null?'INCOMPLETE':num(a.pastRain),'mm',coverageText(a.pastRainCoverage))}${metric('NEXT 72 H FORECAST RAIN',a.nextRain===null?'INCOMPLETE':num(a.nextRain),'mm',coverageText(a.nextRainCoverage))}${metric('PEAK WIND · NEXT 120 H',a.maxWind===null?'INCOMPLETE':num(a.maxWind),'km/h',coverageText(a.windCoverage))}${metric('ELEVATION',state.elevation==null?'—':num(state.elevation,0),'m','Open-Meteo elevation grid · context only')}</div>
      <div class="two-col">${panel('PRECIPITATION CONTEXT','Recent gridded estimate compared with forecast accumulation',`<div class="chart-box"><canvas id="floodChart"></canvas></div>`)}${panel('WEATHER INPUT COVERAGE','Completeness checks for rainfall screening inputs',`<div class="coverage"><div class="list-row"><span>Previous 24-hour precipitation</span><strong>${coverageText(a.pastRainCoverage)}</strong></div><div class="list-row"><span>Next 72-hour forecast precipitation</span><strong>${coverageText(a.nextRainCoverage)}</strong></div><div class="list-row"><span>Next 120-hour wind series</span><strong>${coverageText(a.windCoverage)}</strong></div><div class="list-row"><span>Elevation</span><strong>${state.elevation==null?'Not available':num(state.elevation,0)+' m · context only'}</strong></div><p style="margin-top:12px">${missing.length?'Unavailable inputs: '+missing.join('; ')+'. Incomplete hourly windows are withheld rather than treated as zero.':'All displayed hourly windows are complete for their stated periods. Completeness does not establish that the weather is locally representative or that a flood will occur.'} Flood prediction requires location-matched flood-event labels and independent held-out validation, alongside relevant terrain, drainage, land-cover and river evidence. FORECASTRA currently has no demonstrated flood-model skill score.</p></div>`)}</div>
      <section class="content-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h2>SUPABASE RIVER OBSERVATIONS</h2><p>Stored Tamil Nadu station records · source agency labels retained</p></div><button class="secondary-btn" id="refreshFloodDb">↻ Refresh</button></div><div id="floodDbRows" class="coverage">Loading stored river observations…</div></section>
      <section class="content-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h2>OFFICIAL FLOOD & DISASTER WARNINGS</h2><p>Open issuing-agency bulletins; FORECASTRA does not create official alerts</p></div></div><div id="officialAlertRows" class="coverage">Checking official alert records…</div>
      <div class="report-actions" style="margin-top:12px"><a class="secondary-btn" href="https://sachet.ndma.gov.in/" target="_blank" rel="noreferrer">NDMA SACHET live alerts ↗</a><a class="secondary-btn" href="https://mausam.imd.gov.in/responsive/districtWiseWarningGIS.php" target="_blank" rel="noreferrer">IMD district warnings ↗</a><a class="secondary-btn" href="https://ffs.india-water.gov.in/" target="_blank" rel="noreferrer">CWC flood forecasts ↗</a><a class="secondary-btn" href="https://aff.india-water.gov.in/home.php" target="_blank" rel="noreferrer">CWC 7-day flood advisories ↗</a></div></section>`;
  }
  async function loadFloodDatabase(){
    const river=$('floodDbRows'), alerts=$('officialAlertRows');
    if(!river||!alerts)return;
    river.textContent='Loading stored river observations…';
    alerts.textContent='Loading saved NDMA SACHET CAP records…';
    const refresh=$('refreshFloodDb');
    if(refresh && !refresh.dataset.bound){
      refresh.dataset.bound='1';
      refresh.addEventListener('click',async()=>{
        refresh.disabled=true;refresh.textContent='↻ Checking India feed…';
        await refreshIndiaOfficialWarnings(true);
        await loadFloodDatabase();
        refresh.disabled=false;refresh.textContent='↻ Refresh';
      });
    }
    if(!state.supabase){
      river.textContent='Supabase is not configured. Check the public project URL and publishable key.';
      alerts.textContent='Official warning records are unavailable. Use the government source links below.';
      return;
    }
    const formatIST=value=>{
      if(!value)return 'Not supplied by issuing agency';
      const date=new Date(value);
      if(!Number.isFinite(date.getTime()))return 'Time unavailable';
      return new Intl.DateTimeFormat(languageLocale(),{
        timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',
        hour:'2-digit',minute:'2-digit',hour12:true,timeZoneName:'short'
      }).format(date);
    };
    const safeBulletinUrl=value=>{
      try{
        const url=new URL(value);
        return url.protocol==='https:'&&url.hostname==='sachet.ndma.gov.in'
          ?url.toString():'https://sachet.ndma.gov.in/';
      }catch{return 'https://sachet.ndma.gov.in/';}
    };
    try{
      await refreshIndiaOfficialWarnings(false);
      const [riverResult,alertResult]=await Promise.all([
        state.supabase.from('river_water_levels_raw')
          .select('state,agency,station,river,district,observed_at_local,water_level_m,quality_review_flags')
          .eq('state','Tamil Nadu').order('observed_at_local',{ascending:false}).limit(25),
        state.supabase.from('official_alerts')
          .select('source_agency,hazard_type,severity,headline,description,affected_area,issued_at,expires_at,alert_status,cap_status,cap_msg_type,source_url,original_message,original_description,original_instruction,original_note,source_sender,source_language,event_name,urgency,certainty,source_identifier,onset_at,source_sent_at')
          .eq('source_agency','NDMA SACHET')
          .order('issued_at',{ascending:false}).limit(50)
      ]);
      const rows=riverResult.error?[]:(riverResult.data||[]);
      if(riverResult.error)river.innerHTML='<p>Stored river readings could not be loaded in this request: '+escapeHTML(riverResult.error.message)+'. Official warning records are loaded separately below.</p>';
      else if(!rows.length)river.innerHTML='<p>No river station records are stored yet.</p>';
      else{
        const latest=rows[0].observed_at_local;
        const ageHours=latest?Math.round((Date.now()-new Date(latest).getTime())/3600000):null;
        const freshness=ageHours===null?'Timestamp unavailable':ageHours>48?'STALE DATA · ':'Latest stored record · ';
        river.innerHTML='<p><strong>'+freshness+escapeHTML(latest||'—')+'</strong> · '+rows.length+' latest records shown</p><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>STATION</th><th>RIVER</th><th>DISTRICT</th><th>LEVEL (m)</th><th>OBSERVED</th></tr></thead><tbody>'+rows.map(row=>'<tr><td>'+escapeHTML(row.station||'—')+'</td><td>'+escapeHTML(row.river||'—')+'</td><td>'+escapeHTML(row.district||'—')+'</td><td>'+num(row.water_level_m,2)+'</td><td>'+escapeHTML(row.observed_at_local||'—')+'</td></tr>').join('')+'</tbody></table></div><p class="metric-foot">Agency in database: '+escapeHTML(rows[0].agency||'Not specified')+' · Stored readings may be delayed; do not treat these as a live flood warning.</p>';
      }

      // Saved official bulletins are always displayed independently of feed refresh.
      // A slow upstream CAP refresh must not block previously stored records.
      let official=alertResult.data||[];
      if(alertResult.error){
        // Retry a minimal indexed read so a wide CAP-enrichment query timeout
        // cannot hide the saved original issuer messages.
        const fallback=await state.supabase.from('official_alerts')
          .select('source_agency,hazard_type,severity,headline,affected_area,issued_at,expires_at,alert_status,cap_status,cap_msg_type,source_url,original_message')
          .eq('source_agency','NDMA SACHET')
          .order('issued_at',{ascending:false}).limit(10);
        if(fallback.error)throw new Error('Saved warning records could not be read: '+fallback.error.message);
        official=fallback.data||[];
      }

      const classified=(official||[]).map(item=>({...item,status:classifyOfficialCapRecord(item),source_url:safeBulletinUrl(item.source_url)}));
      state.officialAlerts=classified.map(item=>({...item}));

      const active=classified.filter(item=>item.status==='active');
      const expired=classified.filter(item=>item.status==='expired');
      const unknown=classified.filter(item=>item.status==='unknown');
      const cancelled=classified.filter(item=>item.status==='cancelled');
      const refreshNote=state.officialAlertFeedStatus||'Saved NDMA SACHET CAP records loaded. Live feed refresh has not been verified in this page session.';
      const meta='<div class="info-strip">'+escapeHTML(refreshNote)+' · '+classified.length+' saved alert record(s). All displayed timestamps use IST. Only issuer-verified, unexpired records appear as active.</div>';

      const card=item=>{
        const statusLabel=item.status==='active'?'ACTIVE · EXPIRY VERIFIED'
          :item.status==='expired'?'EXPIRED · HISTORICAL'
          :item.status==='cancelled'?'CANCELLED BY ISSUER':'VALIDITY UNKNOWN';
        const severity=String(item.severity||'Not specified');
        const originalMessage=item.original_message||item.headline||'Original message not supplied by the source';
        const originalDescription=item.original_description||item.description||'';
        const originalInstruction=item.original_instruction||'';
        const originalNote=item.original_note||'';
        const sourceDetails=[
          ['ISSUING AGENCY',item.source_agency||'NDMA SACHET'],
          ['SENDER',item.source_sender||'Not supplied'],
          ['EVENT',item.event_name||item.hazard_type||'Not specified'],
          ['CATEGORY',item.source_category||'Not supplied'],
          ['LANGUAGE',item.source_language||'Not supplied'],
          ['SEVERITY',severity],
          ['URGENCY',item.urgency||'Not supplied'],
          ['CERTAINTY',item.certainty||'Not supplied'],
          ['AFFECTED AREA',item.affected_area||'Not specified in CAP document'],
          ['ISSUED / SENT',formatIST(item.source_sent_at||item.issued_at)],
          ['ONSET',formatIST(item.onset_at)],
          ['EXPIRES',formatIST(item.expires_at)]
        ].map(([label,value])=>'<div class="list-row"><span>'+escapeHTML(label)+'</span><strong>'+escapeHTML(value)+'</strong></div>').join('');
        const originalText='<section class="official-original-message"><div class="eyebrow">ORIGINAL ISSUER MESSAGE · VERBATIM</div><p class="official-original-copy">'+escapeHTML(originalMessage)+'</p></section>';
        const extraText=(label,value)=>value?'<section class="official-original-extra"><strong>'+label+'</strong><p>'+escapeHTML(value)+'</p></section>':'';
        const description=extraText('ORIGINAL DESCRIPTION',originalDescription);
        const instruction=extraText('ISSUER INSTRUCTION',originalInstruction);
        const note=extraText('ISSUER NOTE',originalNote);
        const sourceId=item.source_identifier?'<div class="metric-foot">CAP identifier: '+escapeHTML(item.source_identifier)+'</div>':'';
        return '<article class="content-card official-alert-card" style="margin-top:10px"><div class="api-diagnostics-head"><div><span class="status-pill '+(item.status==='active'?'good':item.status==='expired'?'':'warn')+'">'+statusLabel+'</span><span class="status-pill">'+escapeHTML(severity.toUpperCase())+'</span><h3 style="margin-top:10px">'+escapeHTML(item.hazard_type||'Official alert')+'</h3></div><span class="metric-foot">'+escapeHTML(item.cap_msg_type||'CAP MESSAGE')+'</span></div>'+originalText+'<div class="coverage">'+sourceDetails+'</div>'+description+instruction+note+sourceId+'<a class="text-link" href="'+escapeHTML(item.source_url)+'" target="_blank" rel="noopener noreferrer">Open original issuing-authority bulletin ↗</a></article>';
      };
      const section=(heading,description,items,empty)=>{
        return '<section style="margin-top:14px"><div class="api-diagnostics-head"><div><h3>'+heading+' ('+items.length+')</h3><p>'+description+'</p></div></div>'+(items.length?items.map(card).join(''):'<div class="info-strip">'+empty+'</div>')+'</section>';
      };
      const feedMeta=state.indiaWarningMeta||{};
      alerts.dataset.feedState=feedMeta.error?'error':feedMeta.stale?'stale':feedMeta.cached?'cached':feedMeta.ok?'checked':'not-verified';
      alerts.innerHTML=meta
        +section('ACTIVE OFFICIAL WARNINGS','Only records with a verified future CAP expiry appear here.',active,'No verified unexpired NDMA warnings are currently stored. Check the official NDMA and IMD portals for the latest advisories.')
        +section('EXPIRED WARNINGS','Historical bulletins retained for traceability; these are not live emergencies.',expired,'No expired warning records.')
        +section('CANCELLED WARNINGS','Cancellation status supplied by the issuing authority.',cancelled,'No cancelled warning records.')
        +section('VALIDITY NOT CONFIRMED','Expiry is missing or could not be verified. These are not labelled active.',unknown,'No records with unknown validity.');
    }catch(error){
      if(river.textContent==='Loading stored river observations…')river.textContent='Stored river observations could not be loaded: '+error.message;
      alerts.innerHTML='<div class="info-strip warning-strip"><strong>SAVED OFFICIAL WARNING RECORDS COULD NOT BE LOADED</strong><br>'+escapeHTML(error.message)+'<br>This is a database retrieval problem, not evidence that no warning exists. Try refreshing the saved records later and verify current instructions directly with NDMA SACHET and IMD.</div>';
    }
  }
  function cycloneSourceStatusLabel(source){
    if(source?.status==='auth_required')return 'API CREDENTIAL REQUIRED';
    if(source?.status==='auth_error')return 'CREDENTIAL REJECTED';
    if(source?.status==='timeout')return 'TEMPORARY TIMEOUT';
    if(source?.status==='partial_data')return 'ONLINE · PARTIAL DATA';
    if(source?.status==='connected_empty')return 'ONLINE · 0 MATCHES';
    return source?.ok?'ONLINE · DATA RECEIVED':'UNAVAILABLE';
  }
  function cyclonePage() {
    const records=state.cycloneRecords||[];
    const official=records.filter(r=>r.kind==='official_alert');
    const global=records.filter(r=>r.kind==='global_event');
    const imdTracks=records.filter(r=>r.kind==='official_track');
    const imdForecastPoints=imdTracks.reduce((sum,r)=>sum+(Array.isArray(r.forecastTrack)?r.forecastTrack.length:0),0);
    const active=records.filter(r=>r.status==='active'||r.status==='event record · verify latest bulletin');
    const expired=records.filter(r=>r.status==='expired');
    const rows=records.map((r,i)=>`<tr><td><strong>${escapeHTML(r.title)}</strong><div class="cyclone-row-sub">${escapeHTML(r.event||'Tropical cyclone')} · ${escapeHTML(r.source)}${r.kind==='historical_track'?' · '+(Array.isArray(r.track)?r.track.length:0)+' observed track points · max wind '+(r.maxWindKt??'not reported')+' kt · min pressure '+(r.minPressureHpa??'not reported')+' hPa':''}</div></td><td>${escapeHTML(r.kind==='historical_track'?'Historical best track':(r.severity||'Not specified'))}</td><td>${escapeHTML(r.area||'Not specified')}</td><td>${r.issuedAt?escapeHTML(new Date(r.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not supplied'}</td><td><span class="status-pill ${r.status==='expired'?'off':r.status==='active'?'warn':'off'}">${escapeHTML(r.status||'Unknown')}</span></td><td><a class="text-link" href="${escapeHTML(r.url)}" target="_blank" rel="noopener noreferrer">Source ↗</a></td></tr>`).join('');
    const sourceRows=(state.cycloneSources||[]).map(s=>`<div class="list-row"><span>${escapeHTML(s.name)}</span><strong class="${s.ok&&s.status!=='partial_data'?'':'cyclone-source-error'}">${cycloneSourceStatusLabel(s)}${s.recordsReturned!=null?' · '+Number(s.recordsReturned).toLocaleString(languageLocale())+' records':''}${s.error?' · '+escapeHTML(s.error):''}</strong></div>`).join('');
    const dateDefault=isoDate();
    return `${pageHeading('Cyclone Intelligence','Multi-source tropical cyclone monitoring · official alerts · global events · offline cache',`<button class="primary-btn" id="refreshCyclone">↻ Refresh sources</button>`)}
      <div class="cyclone-hero">
        <div><div class="eyebrow">FORECASTRA · NORTH INDIAN OCEAN WATCH</div><h2>CYCLONE SITUATIONAL AWARENESS</h2><p>Live official bulletins and global event records, with cached last-known data when offline.</p></div>
        <div class="cyclone-updated"><span id="cycloneConnection" class="status-pill off">${state.cycloneOffline?'OFFLINE CACHE':records.length?'DATA LOADED':'AWAITING REFRESH'}</span><small>Last provider check</small><strong>${state.cycloneFetchedAt?escapeHTML(new Date(state.cycloneFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not available'}</strong></div>
      </div>
      <div class="metric-grid cyclone-metrics">
        ${metric('TRACK / ALERT RECORDS',records.length,'','Current query results')}
        ${metric('LIVE IMD TRACKS',imdTracks.length,'','Official track feed · observed positions')}
        ${metric('FORECAST POSITIONS',imdForecastPoints,'','IMD forecast positions · not certainty')}
        ${metric('OFFICIAL BULLETINS',official.length,'','IMD CAP + NDMA SACHET')}
        ${metric('GLOBAL EVENTS',global.length,'','GDACS tropical cyclone feed')}${metric('HISTORICAL TRACKS',records.filter(r=>r.kind==='historical_track').length,'','NOAA IBTrACS · North Indian Ocean')}
        ${metric('EXPIRED BULLETINS',expired.length,'','Shown separately · never live')}
      </div>
      <div class="cyclone-toolbar content-card">
        <div class="cyclone-mode"><button class="small-btn ${state.cycloneMode==='current'?'active':''}" id="cycloneCurrent">Current monitoring</button><button class="small-btn ${state.cycloneMode==='history'?'active':''}" id="cycloneHistory">Historical search</button></div>
        <div class="cyclone-dates"><label>From <input type="date" id="cycloneFrom" value="${state.cycloneFrom||(state.cycloneMode==='history'?'1900-01-01':dateAgo(30))}"></label><label>To <input type="date" id="cycloneTo" value="${state.cycloneTo||dateDefault}"></label><button class="secondary-btn" id="runCycloneSearch">Load records</button></div>
      </div>
      <div class="two-col cyclone-grid">
        <div class="content-card"><div class="cyclone-section-head"><h3>GLOBAL TRACKING MAP</h3><span>Solid = observed track · dashed = IMD forecast positions · forecast is uncertain</span></div><div class="map-card cyclone-map"><div id="cycloneGlobe" class="map-canvas"></div><div class="map-foot" id="cycloneMapFoot">SATELLITE BASEMAP · CYCLONE POINTS LOAD FROM VERIFIED FEEDS</div></div><div class="cyclone-legend"><span><i class="legend-dot official"></i>Official bulletins</span><span><i class="legend-dot global"></i>Global events</span><span><i class="legend-dot location"></i>Selected location</span><span>Red line: observed · Amber dashed: forecast</span></div></div>
        <div class="side-stack">
          <div class="content-card"><h3>FEED CONNECTIVITY</h3><p>Provider reachability and returned cyclone data are shown separately. “Online · 0 matches” is not an all-clear; a failed source does not erase other feeds.</p><div id="cycloneSources">${sourceRows||'<div class="coverage">Refresh to test the feeds.</div>'}</div><p class="metric-foot">The structured IMD Cyclone Track API requires an IMD-issued credential. The SACHET endpoint used here is the Tamil-language RSS feed, not a Tamil Nadu-only feed. The IMD API credential requirement does not block the separate IMD CAP, SACHET RSS or GDACS checks.</p><a class="text-link" href="https://api.imd.gov.in/public/index.php" target="_blank" rel="noopener noreferrer">IMD API Management Portal · registration and access ↗</a></div>
          <div class="content-card"><h3>OFFICIAL WARNING PORTALS</h3>
            <div class="list-row"><span>IMD · Cyclone warnings</span><a class="text-link" href="https://mausam.imd.gov.in/" target="_blank" rel="noopener noreferrer">Open ↗</a></div>
            <div class="list-row"><span>RSMC New Delhi · bulletins & best tracks</span><a class="text-link" href="https://rsmcnewdelhi.imd.gov.in/" target="_blank" rel="noopener noreferrer">Open ↗</a></div>
            <div class="list-row"><span>NDMA SACHET · public alerts</span><a class="text-link" href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">Open ↗</a></div>
            <div class="list-row"><span>GDACS · global events</span><a class="text-link" href="https://www.gdacs.org/" target="_blank" rel="noopener noreferrer">Open ↗</a></div>
          </div>
          <div class="content-card"><h3>HISTORICAL BEST-TRACK ARCHIVE</h3><p>NOAA IBTrACS combines historical best-track records from multiple meteorological agencies. Historical best tracks are not real-time forecasts.</p><a class="text-link" href="https://www.ncei.noaa.gov/products/international-best-track-archive" target="_blank" rel="noopener noreferrer">Open NOAA IBTrACS ↗</a><br><a class="text-link" href="https://rsmcnewdelhi.imd.gov.in/" target="_blank" rel="noopener noreferrer">Open IMD RSMC archives ↗</a></div>
        </div>
      </div>
      <div class="content-card cyclone-records"><div class="cyclone-section-head"><h3>CYCLONE ALERTS & EVENT REGISTER</h3><span>${records.length} records · ${active.length} current/event records · ${expired.length} expired</span></div>
        <div class="info-strip">Historical search retrieves NOAA IBTrACS North Indian Ocean best-track observations (historical records, not forecasts). Current monitoring separately checks IMD CAP, NDMA SACHET and GDACS. Official alerts are distinguished from global event records; missing expiry or location data is never inferred.</div>
        <div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>EVENT / ISSUING SOURCE</th><th>SEVERITY</th><th>AREA</th><th>ISSUED (IST)</th><th>VALIDITY</th><th>ORIGINAL SOURCE</th></tr></thead><tbody id="cycloneRecordRows">${rows||'<tr><td colspan="6" class="empty-cell">No cyclone records loaded yet. Select Refresh sources.</td></tr>'}</tbody></table></div>
      </div>
      <div class="info-strip warning-strip">FORECASTRA is a monitoring and research interface, not an emergency-warning authority. For decisions, follow current IMD and NDMA instructions. Forecast tracks, landfall probabilities and storm-surge warnings are not fabricated or inferred from event points.</div>`;
  }
  async function loadCycloneIntel(mode='current'){
    const status=$('cycloneConnection'),rows=$('cycloneRecordRows'),sources=$('cycloneSources');
    if(status){status.textContent='CHECKING SOURCES…';status.className='status-pill warn';}
    if(rows)rows.innerHTML='<tr><td colspan="6" class="empty-cell">Checking official and global cyclone feeds…</td></tr>';
    if(!state.supabase){if(status){status.textContent='SUPABASE NOT CONNECTED';status.className='status-pill off';}if(rows)rows.innerHTML='<tr><td colspan="6" class="empty-cell">Supabase is not configured. Cached records may still be available on this browser.</td></tr>';return;}
    const from=$('cycloneFrom')?.value||new Date(Date.now()-30*86400000).toISOString().slice(0,10);
    const to=$('cycloneTo')?.value||isoDate();
    if(from>to){statusToast('Start date must be before end date.',true);return;}
    try{
      const {data,error}=await state.supabase.functions.invoke('forecastra-cyclone-intel',{body:{mode,from,to}});
      if(error)throw new Error(error.message||'Cyclone intelligence request failed.');
      if(Array.isArray(data?.sources))state.cycloneSources=data.sources;
      if(data?.failed)throw new Error(data.error||'Live cyclone feeds are unavailable; cached records are being preserved.');
      if(data?.error)throw new Error(data.error);
      state.cycloneRecords=Array.isArray(data.records)?data.records:[];
      state.cycloneSources=Array.isArray(data.sources)?data.sources:[];
      state.cycloneFetchedAt=data.fetchedAt||new Date().toISOString();state.cycloneOffline=false;
      try{localStorage.setItem('forecastraCycloneCache',JSON.stringify({records:state.cycloneRecords,sources:state.cycloneSources,fetchedAt:state.cycloneFetchedAt}));}catch(e){console.warn('Cyclone cache could not be saved',e);}
      if(status){const responding=state.cycloneSources.filter(s=>s.ok).length;status.textContent=responding+' / '+state.cycloneSources.length+' PROVIDERS RESPONDED';status.className='status-pill '+(responding===state.cycloneSources.length?'':'warn');}
      if(sources)sources.innerHTML=state.cycloneSources.map(s=>'<div class="list-row"><span>'+escapeHTML(s.name)+'</span><strong class="'+(s.ok&&s.status!=='partial_data'?'':'cyclone-source-error')+'">'+cycloneSourceStatusLabel(s)+(s.recordsReturned!=null?' · '+Number(s.recordsReturned).toLocaleString(languageLocale())+' records':'')+(s.error?' · '+escapeHTML(s.error):'')+'</strong></div>').join('');
      renderCycloneRows();drawCycloneEntities();
      const foot=$('cycloneMapFoot');if(foot)foot.textContent='LAST PROVIDER CHECK · '+new Date(state.cycloneFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST';
    }catch(error){
      console.error('Cyclone feed refresh failed',error);
      try{const cache=JSON.parse(localStorage.getItem('forecastraCycloneCache')||'null');if(cache?.records){state.cycloneRecords=cache.records;if(!state.cycloneSources.length)state.cycloneSources=cache.sources||[];state.cycloneFetchedAt=cache.fetchedAt;state.cycloneOffline=true;renderCycloneRows();drawCycloneEntities();if(sources)sources.innerHTML='<div class="info-strip warning-strip">Live refresh failed. Showing this browser’s previously cached records.</div>';if(status){status.textContent='OFFLINE · CACHED DATA';status.className='status-pill off';}return;}}catch(cacheError){console.warn(cacheError);}
      if(status){status.textContent='FEED ERROR';status.className='status-pill off';}
      if(rows)rows.innerHTML='<tr><td colspan="6" class="empty-cell">'+escapeHTML(error.message)+'</td></tr>';
      if(sources)sources.innerHTML='<div class="info-strip warning-strip">'+escapeHTML(error.message)+'</div>';
    }
  }
  function renderCycloneRows(){
    const rows=$('cycloneRecordRows');if(!rows)return;
    const records=state.cycloneRecords||[];
    if(!records.length){rows.innerHTML='<tr><td colspan="6" class="empty-cell">No cyclone records in this period. This does not prove there is no local weather hazard; check official IMD bulletins.</td></tr>';return;}
    rows.innerHTML=records.map(r=>'<tr><td><strong>'+escapeHTML(r.title)+'</strong><div class="cyclone-row-sub">'+escapeHTML(r.event||'Tropical cyclone')+' · '+escapeHTML(r.source)+(r.kind==='historical_track'?' · '+(Array.isArray(r.track)?r.track.length:0)+' observed track points · max wind '+(r.maxWindKt??'not reported')+' kt · min pressure '+(r.minPressureHpa??'not reported')+' hPa':'')+'</div></td><td>'+escapeHTML(r.kind==='historical_track'?'Historical best track':(r.severity||'Not specified'))+'</td><td>'+escapeHTML(r.area||'Not specified')+'</td><td>'+(r.issuedAt?escapeHTML(new Date(r.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not supplied')+'</td><td><span class="status-pill '+(r.status==='expired'?'off':r.status==='active'?'warn':'off')+'">'+escapeHTML(r.status||'Unknown')+'</span></td><td><a class="text-link" href="'+escapeHTML(r.url)+'" target="_blank" rel="noopener noreferrer">Source ↗</a></td></tr>').join('');
  }
  function drawCycloneEntities(){
    const viewer=state.viewer,C=window.Cesium;if(!viewer||viewer.isDestroyed?.()||!C)return;
    viewer.entities.values.filter(e=>e.properties?.forecastraCyclone?.getValue?.()).forEach(e=>viewer.entities.remove(e));
    for(const r of state.cycloneRecords||[]){
      const point=r.geometry,track=Array.isArray(r.track)?r.track:[],forecastTrack=Array.isArray(r.forecastTrack)?r.forecastTrack:[],
        isHistorical=r.kind==='historical_track',isOfficialTrack=r.kind==='official_track';
      const observedPositions=[];
      for(const p of track){const lat=Number(p.lat),lon=Number(p.lon);if(Number.isFinite(lat)&&Number.isFinite(lon))observedPositions.push(C.Cartesian3.fromDegrees(lon,lat));}
      if(observedPositions.length>1)viewer.entities.add({
        polyline:{positions:observedPositions,width:isHistorical?2.5:3,material:isHistorical?C.Color.fromCssColorString('#49b9dc').withAlpha(.82):C.Color.fromCssColorString(isOfficialTrack?'#ff6577':'#ff9d62').withAlpha(.9),clampToGround:false},
        properties:{forecastraCyclone:true,source:r.source,url:r.url}
      });
      if(forecastTrack.length){
        const forecastPositions=[];
        for(const p of forecastTrack){const lat=Number(p.lat),lon=Number(p.lon);if(Number.isFinite(lat)&&Number.isFinite(lon))forecastPositions.push(C.Cartesian3.fromDegrees(lon,lat));}
        if(forecastPositions.length>1&&C.PolylineDashMaterialProperty)viewer.entities.add({
          polyline:{positions:forecastPositions,width:3,material:new C.PolylineDashMaterialProperty({color:C.Color.fromCssColorString('#f6bd55'),dashLength:14}),clampToGround:false},
          properties:{forecastraCyclone:true,source:r.source,url:r.url}
        });
        forecastTrack.forEach((p,index)=>{
          const lat=Number(p.lat),lon=Number(p.lon);if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          viewer.entities.add({position:C.Cartesian3.fromDegrees(lon,lat),point:{pixelSize:index===0?8:6,color:C.Color.fromCssColorString('#f6bd55'),outlineColor:C.Color.WHITE,outlineWidth:1},label:{text:index===0?'IMD forecast':'',font:'9px sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.BLACK,outlineWidth:2,style:C.LabelStyle.FILL_AND_OUTLINE,verticalOrigin:C.VerticalOrigin.BOTTOM,pixelOffset:new C.Cartesian2(0,-10)},properties:{forecastraCyclone:true,source:r.source,url:r.url}});
        });
      }
      if(!point||!Number.isFinite(Number(point.lat))||!Number.isFinite(Number(point.lon)))continue;
      const official=r.kind==='official_alert',color=official?C.Color.fromCssColorString('#ffb34b'):isOfficialTrack?C.Color.fromCssColorString('#ff6577'):isHistorical?C.Color.fromCssColorString('#49b9dc'):C.Color.fromCssColorString('#ff5d70');
      viewer.entities.add({position:C.Cartesian3.fromDegrees(Number(point.lon),Number(point.lat)),point:{pixelSize:official?13:isHistorical?7:11,color,outlineColor:C.Color.WHITE,outlineWidth:2},label:{text:String(r.title||'Cyclone').slice(0,40),font:'11px sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.BLACK,outlineWidth:3,style:C.LabelStyle.FILL_AND_OUTLINE,verticalOrigin:C.VerticalOrigin.BOTTOM,pixelOffset:new C.Cartesian2(0,-12),scaleByDistance:new C.NearFarScalar(1e6,1,1.5e7,.45)},properties:{forecastraCyclone:true,source:r.source,url:r.url}});
    }
  }
  function restoreCycloneCache(){
    try{const cache=JSON.parse(localStorage.getItem('forecastraCycloneCache')||'null');if(cache?.records){state.cycloneRecords=cache.records;state.cycloneSources=cache.sources||[];state.cycloneFetchedAt=cache.fetchedAt;state.cycloneOffline=true;}}catch{}
  }
  function climatePage() {
    const daily = state.weather?.daily || {};
    const todayIndex = currentDailyIndex(daily);
    const todayMax = todayIndex >= 0 ? daily.temperature_2m_max?.[todayIndex] : null;
    const todayMin = todayIndex >= 0 ? daily.temperature_2m_min?.[todayIndex] : null;
    const forecastRainTotal = dailyForecastIndices(daily,7).reduce((sum,index)=>sum+(Number(daily.precipitation_sum?.[index])||0),0);
    const forecastMaxWind = Math.max(0,...dailyForecastIndices(daily,7).map(index=>Number(daily.wind_speed_10m_max?.[index])).filter(Number.isFinite));
    return `${pageHeading('Climate Analytics','Compare current forecast context with stored historical weather and global climate archives')}
      <div class="info-strip climate-study-note"><strong>FORECAST CONTEXT AND HISTORICAL ARCHIVES</strong><p>The headline metrics and first charts show short-range weather forecast context, not a climate normal.</p><p>The historical panels compare NASA POWER (1981–latest available), ECMWF ERA5 (2020–latest available) and the finer ERA5-Land grid (1991–latest available) at the Chennai reference location. ERA5-Land also provides modelled soil-moisture and soil-temperature context. A separate NASA GISTEMP v4 global land–ocean anomaly series covers 1880–latest ingested. None of these gridded products is a direct ground-station or soil-probe record.</p><p>These products have different resolutions and methods. Compare their outputs separately; do not average them or treat modelled soil moisture as a local field measurement. They support historical exploration, not a validated local climate-trend or landslide-probability claim.</p></div>
      <div class="metric-grid">${metric('DAILY MAX TEMP',num(todayMax),'°C','Today forecast')}${metric('DAILY MIN TEMP',num(todayMin),'°C','Today forecast')}${metric('WEEK RAIN TOTAL',num(forecastRainTotal),'mm','Today and next six forecast days')}${metric('MAX WIND',num(forecastMaxWind),'km/h','Today and next six forecast days')}</div>
      <div class="two-col">${panel('TEMPERATURE RANGE','Daily forecast · °C',`<div class="chart-box"><canvas id="climateTempChart"></canvas></div>`)}${panel('PRECIPITATION PATTERN','Daily forecast · mm',`<div class="chart-box"><canvas id="climateRainChart"></canvas></div>`)}</div>
      <h3 class="climate-section-title">HISTORICAL CLIMATE ARCHIVE · REAL STORED RECORDS</h3>
      <div id="climateArchiveStatus" class="info-strip">Loading the stored NASA POWER and GISTEMP archives…</div>
      <div class="two-col">
        ${panel('CHENNAI MONTHLY MEAN TEMPERATURE','NASA POWER vs ERA5 vs ERA5-Land · separate gridded products · °C',`<div class="chart-box"><canvas id="climateHistoricalTempChart"></canvas></div>`)}
        ${panel('CHENNAI MONTHLY PRECIPITATION','NASA POWER vs ECMWF ERA5 · monthly sum of daily precipitation · mm/month',`<div class="chart-box"><canvas id="climateHistoricalRainChart"></canvas></div>`)}
      </div>
      ${panel('GLOBAL MONTHLY TEMPERATURE ANOMALY','NASA GISTEMP v4 · global land–ocean average · °C relative to 1951–1980',`<div class="chart-box"><canvas id="climateGlobalAnomalyChart"></canvas></div>`)}
      <div class="two-col">
        ${panel('CHENNAI SOIL MOISTURE PROFILE','ERA5-Land daily model mean · volumetric water content · m³/m³',`<div class="chart-box"><canvas id="climateSoilMoistureChart"></canvas></div>`)}
        ${panel('NEAR-SURFACE SOIL TEMPERATURE','ERA5-Land daily model mean · 0–7 cm layer · °C',`<div class="chart-box"><canvas id="climateSoilTemperatureChart"></canvas></div>`)}
      </div>
      <section class="content-card" style="margin-top:12px">
        <div class="section-kicker">NOAA GHCN-DAILY · STATION OBSERVATIONS</div>
        <h3 style="margin:6px 0">MADRAS MINAMBAKKAM · STATION IN020040900</h3>
        <p class="metric-foot">Actual daily station observations, separate from NASA POWER and ERA5 grid estimates. Temperature and precipitation have different periods of record. The charts show monthly summaries of available daily values; missing days and quality flags are not filled in.</p>
        <div id="ghcndStationStatus" class="info-strip">Loading the verified NOAA daily station archive…</div>
        <div class="two-col">
          ${panel('STATION TEMPERATURE HISTORY','Monthly average of daily TAVG / TMAX / TMIN values · °C',`<div class="chart-box"><canvas id="ghcndStationTempChart"></canvas></div>`)}
          ${panel('STATION PRECIPITATION HISTORY','Sum of available daily PRCP values per month · mm/month',`<div class="chart-box"><canvas id="ghcndStationRainChart"></canvas></div>`)}
        </div>
        <p class="data-note">NOAA source station: MADRAS MINAMBAKKAM, 13.000°N, 80.183°E. Precipitation starts in 1901; temperature series starts in 1957. NOAA quality and measurement flags are retained in the daily table. No missing days are treated as zero rainfall.</p>
      </section>
      <p class="metric-foot">NASA POWER, ERA5 and ERA5-Land are gridded estimates, not station thermometers. ERA5-Land soil moisture and soil temperature are model estimates, not probe readings or a direct measurement of a specific property. Differences can arise from grid resolution, model physics and data assimilation. GISTEMP is a global aggregate, not a local Chennai series.</p>
      <h3 class="climate-section-title">CLIMATE INTELLIGENCE · SCIENTIFIC ANALYSIS FRAMEWORK</h3>
      <div class="two-col">
      <div class="content-card"><h3>TEMPERATURE & HEAT EXTREMES</h3><ul><li><strong>Mean temperature:</strong> annual and seasonal averages.</li><li><strong>Temperature anomalies:</strong> departures from a defined climatological normal.</li><li><strong>Hot days and warm nights:</strong> frequency above locally appropriate thresholds.</li><li><strong>Heatwaves:</strong> duration, intensity, frequency and spatial extent using documented definitions.</li><li><strong>Cold extremes:</strong> cold spells and cold-night frequency where relevant.</li><li><strong>Urban heat:</strong> assess land-cover and urbanisation effects separately.</li></ul></div>
      <div class="content-card"><h3>RAINFALL & WATER CYCLE</h3><ul><li><strong>Annual and seasonal rainfall:</strong> totals and departures from normal.</li><li><strong>Wet-day frequency:</strong> days above a documented threshold.</li><li><strong>Heavy precipitation:</strong> Rx1day, Rx5day and percentile-based indices.</li><li><strong>Dry spells:</strong> consecutive days below a defined rainfall threshold.</li><li><strong>Monsoon behaviour:</strong> onset, withdrawal and seasonal distribution.</li><li><strong>Drought:</strong> precipitation deficits and standardised indices such as SPI.</li></ul></div>
      <div class="content-card"><h3>ATMOSPHERIC CIRCULATION</h3><ul><li><strong>Humidity:</strong> relative humidity and moisture availability.</li><li><strong>Pressure:</strong> sea-level pressure patterns and gradients.</li><li><strong>Wind:</strong> speed, direction and seasonal circulation.</li><li><strong>Cloud and radiation:</strong> cloud cover and surface energy balance.</li><li><strong>Evapotranspiration:</strong> atmospheric water demand.</li><li><strong>Ocean context:</strong> sea-surface temperature and large-scale climate patterns.</li></ul></div>
      <div class="content-card"><h3>CLIMATE IMPACT & COMPOUND HAZARDS</h3><ul><li><strong>Heat stress:</strong> combine temperature and humidity using validated indices.</li><li><strong>Flood-relevant rainfall:</strong> assess alongside terrain, drainage, soil and river conditions.</li><li><strong>Agricultural stress:</strong> examine rainfall, temperature, soil moisture and vegetation.</li><li><strong>Coastal context:</strong> sea level, ocean temperature and exposure.</li><li><strong>Fire weather:</strong> heat, humidity, wind and fuel dryness.</li><li><strong>Compound extremes:</strong> examine interacting hazards without assuming causation.</li></ul></div></div>
      <h3 class="climate-section-title">HISTORICAL CLIMATE · BASELINES · ANOMALIES</h3>
      <div class="info-strip"><strong>Reference period:</strong> a common climatological normal is <strong>1991–2020</strong>. An anomaly is the value minus the corresponding baseline value. Compare the same season, variable, location and method.</div>
      <div class="two-col"><div class="content-card"><h3>HISTORICAL DATA WORKFLOW</h3><ol><li>Acquire long-term daily or monthly records from a documented source.</li><li>Check missing values, outliers, quality flags and completeness.</li><li>Inspect station moves, instrument changes and inhomogeneities.</li><li>Choose and document the reference period.</li><li>Calculate monthly, seasonal and annual averages and anomalies.</li><li>Evaluate trends, variability and uncertainty.</li></ol></div><div class="content-card"><h3>STATISTICAL METHODS</h3><ul><li><strong>Linear regression:</strong> estimate a linear rate of change and inspect assumptions.</li><li><strong>Mann–Kendall:</strong> non-parametric monotonic trend test, accounting for serial correlation.</li><li><strong>Sen’s slope:</strong> robust estimate of trend magnitude.</li><li><strong>Moving averages:</strong> show smoothed variability, not a substitute for trend tests.</li><li><strong>Percentile indices:</strong> assess changes in extremes against a reference distribution.</li><li><strong>Uncertainty:</strong> report confidence intervals and spatial representativeness.</li></ul></div></div>
      <h3 class="climate-section-title">DATA SOURCES & EVIDENCE STATUS</h3>
      <div class="content-card"><div class="list-row"><strong>Open-Meteo Forecast</strong><span>Current conditions and short-range forecast used in the live snapshot</span></div><div class="list-row"><strong>Open-Meteo Historical Weather / ERA5</strong><span>Historical gridded reanalysis; not a direct station observation</span></div><div class="list-row"><strong>NASA POWER</strong><span>Research meteorological and solar variables; connection must be verified</span></div><div class="list-row"><strong>IMD</strong><span>Official observations, climate summaries and warnings</span></div><div class="list-row"><strong>NASA satellite products</strong><span>Land-surface temperature and vegetation indicators; require quality-flag interpretation</span></div><p class="metric-foot"><strong>Transparency:</strong> listing a provider does not mean its data is connected. Only retrieved and verified data should be labelled loaded.</p></div>
      <div class="info-strip climate-study-note"><strong>SCIENTIFIC LIMITATION — NO UNSUPPORTED CLIMATE CLAIMS</strong><p><strong>Weather is not climate.</strong> A short forecast cannot establish a climate trend. A single location's short record cannot establish global warming. Event attribution requires dedicated scientific methods and evidence.</p><p><strong>FORECASTRA's role:</strong> organise environmental evidence, explain indicators, expose data gaps and support research—not replace official climate assessments or emergency warnings.</p></div></div>`;
  }
  function disasterPage() {
    const from=state.hazardFrom||dateAgo(7),to=state.hazardTo||isoDate(new Date());
    return pageHeading('Disaster Monitoring','See where events are reported, what happened and which source reported them','<button class="primary-btn" id="refreshHazards">↻ Refresh events</button>')+
      '<section class="content-card disaster-toolbar"><div class="cyclone-dates"><label>From <input type="date" id="hazardFrom" value="'+escapeHTML(from)+'"></label><label>To <input type="date" id="hazardTo" value="'+escapeHTML(to)+'"></label><button class="secondary-btn" id="loadHazardHistory">Apply dates</button></div><span class="text-muted" id="hazardStatus">'+(state.hazardOffline?'Showing saved event records':state.hazardFetchedAt?'Last checked '+escapeHTML(new Date(state.hazardFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Loading recent events…')+'</span></section>'+
      '<div id="disasterMetrics" class="disaster-metric-row"></div>'+
      '<section class="content-card disaster-map-card"><div class="api-diagnostics-head"><div><h2>EVENT LOCATIONS</h2><p>Only source records with coordinates appear as map pins.</p></div><div class="disaster-map-legend"><span><i class="disaster-dot disaster-dot-red"></i> High</span><span><i class="disaster-dot disaster-dot-orange"></i> Medium</span><span><i class="disaster-dot disaster-dot-green"></i> Low</span></div></div><div id="disasterEventMap" class="intel-map intel-map-tall"></div><div id="disasterMapStatus" class="info-strip">Loading geocoded events…</div></section>'+
      '<section class="content-card disaster-events-panel"><div class="api-diagnostics-head"><div><h2>EVENT DETAILS</h2><p>Short explanations, area, source and report time.</p></div><span class="status-pill" id="disasterEventCount">0 events</span></div>'+
      '<div class="disaster-filter-row"><label for="disasterHazardFilter">Hazard</label><select id="disasterHazardFilter" class="intel-select"><option value="all">All types</option><option value="earthquake">Earthquake</option><option value="flood">Flood</option><option value="cyclone">Cyclone</option><option value="wildfire">Wildfire</option><option value="drought">Drought</option><option value="volcano">Volcano</option><option value="other">Other</option></select><label for="disasterSeverityFilter">Level</label><select id="disasterSeverityFilter" class="intel-select"><option value="all">All levels</option><option value="red">High</option><option value="orange">Medium</option><option value="green">Low</option><option value="unknown">Not supplied</option></select></div>'+
      '<div id="disasterEventCards" class="disaster-event-grid"><div class="info-strip">Loading event details…</div></div></section>'+
      '<section class="content-card disaster-official-panel"><div class="api-diagnostics-head"><div><h2>OFFICIAL INDIA ALERTS</h2><p>Government-issued bulletins are separate from global event detections.</p></div><button class="secondary-btn" id="refreshOfficialHazards">↻ Refresh official alerts</button></div><div id="officialHazardMessages">'+(typeof officialHazardMessagesMarkup==='function'?officialHazardMessagesMarkup():'')+'</div></section>'+
      '<section class="content-card disaster-source-panel"><h2>FEED STATUS</h2><div id="hazardSources">'+((state.hazardSources||[]).map(source=>'<div class="list-row"><span>'+escapeHTML(source.name)+'</span><strong>'+escapeHTML(cycloneSourceStatusLabel(source))+'</strong></div>').join('')||'<p class="metric-foot">Refresh events to check source availability.</p>')+'</div></section>';
  }
  function disasterEventTone(record){
    const level=String(record?.severity||'').toLowerCase();
    if(/\bred\b|extreme|very high|severe|major/.test(level))return 'red';
    if(/\borange\b|moderate|medium|high/.test(level))return 'orange';
    if(/\bgreen\b|minor|low/.test(level))return 'green';
    const magnitude=level.match(/magnitude\s*([0-9]+(?:\.[0-9]+)?)/i);
    if(magnitude){const value=Number(magnitude[1]);return value>=6?'red':value>=5?'orange':'green';}
    return 'unknown';
  }
  function disasterEventPoint(record){
    const geometry=record?.geometry||{};
    const lat=Number(geometry.lat??record.latitude),lon=Number(geometry.lon??record.longitude);
    return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null;
  }
  function disasterEventExplanation(record){
    const hazard=String(record?.hazard||'Hazard event').toLowerCase();
    const area=String(record?.area||'the source did not specify an area');
    const severity=String(record?.severity||'level not supplied');
    if(hazard.includes('earthquake'))return 'An earthquake was recorded near '+area+'. The source reports '+severity+'. This is an observed event record, not a prediction.';
    if(hazard.includes('flood'))return 'A flood event was reported for '+area+'. The source level is '+severity+'. Check the linked source for the latest affected-area details.';
    if(hazard.includes('cyclone')||hazard.includes('tropical'))return 'A tropical-cyclone event or track was reported near '+area+'. Source level: '+severity+'. Check the original update for its latest position and forecast.';
    if(hazard.includes('wildfire')||hazard.includes('fire'))return 'A wildfire event was detected or reported near '+area+'. Source level: '+severity+'. The pin shows the source location, not the full fire boundary.';
    if(hazard.includes('volcano'))return 'Volcanic activity was reported for '+area+'. Source level: '+severity+'. Read the source update for the monitoring status and affected area.';
    if(hazard.includes('drought'))return 'A drought-related event was recorded for '+area+'. Source level: '+severity+'. The record is regional context, not a street-level impact estimate.';
    return 'A '+String(record?.hazard||'hazard')+' event was reported for '+area+'. Source level: '+severity+'. Open the original record for its full details.';
  }
  function renderDisasterEvents(){
    const mapNode=$('disasterEventMap'),cards=$('disasterEventCards');if(!mapNode||!cards)return;
    const all=Array.isArray(state.hazardRecords)?state.hazardRecords:[];
    const type=String($('disasterHazardFilter')?.value||'all').toLowerCase();
    const level=String($('disasterSeverityFilter')?.value||'all').toLowerCase();
    const matches=all.filter(record=>{
      const hazard=String(record.hazard||'').toLowerCase();
      const hazardOk=type==='all'||hazard.includes(type)||(type==='cyclone'&&hazard.includes('tropical'))||(type==='wildfire'&&hazard.includes('fire'));
      const tone=disasterEventTone(record);return hazardOk&&(level==='all'||tone===level);
    }).sort((a,b)=>(Date.parse(b.issuedAt||'')||0)-(Date.parse(a.issuedAt||'')||0));
    const mapped=matches.filter(record=>disasterEventPoint(record));
    const metrics=$('disasterMetrics');
    if(metrics){
      const high=matches.filter(r=>disasterEventTone(r)==='red').length,medium=matches.filter(r=>disasterEventTone(r)==='orange').length;
      metrics.innerHTML='<div class="disaster-metric-card"><span>EVENT RECORDS</span><strong>'+matches.length+'</strong><small>In selected dates and filters</small></div>'+
        '<div class="disaster-metric-card"><span>LOCATED ON MAP</span><strong>'+mapped.length+'</strong><small>Source supplied coordinates</small></div>'+
        '<div class="disaster-metric-card"><span>HIGH SOURCE LEVEL</span><strong>'+high+'</strong><small>Red / severe / high</small></div>'+
        '<div class="disaster-metric-card"><span>MEDIUM SOURCE LEVEL</span><strong>'+medium+'</strong><small>Orange / moderate</small></div>';
    }
    const count=$('disasterEventCount');if(count)count.textContent=matches.length+' events · '+mapped.length+' mapped';
    const status=$('disasterMapStatus');
    if(!window.L){if(status)status.textContent='The map library is unavailable. Event cards are still shown below.';}
    else{
      if(!state.disasterMap)state.disasterMap=intelMapCreate('disasterEventMap',[20.5937,78.9629],3);
      if(state.disasterMap){
        if(state.disasterMarkerLayer)state.disasterMap.removeLayer(state.disasterMarkerLayer);
        const layer=L.layerGroup();
        mapped.slice(0,500).forEach(record=>{
          const point=disasterEventPoint(record),tone=disasterEventTone(record);
          const color=tone==='red'?'#ef5864':tone==='orange'?'#f0a342':tone==='green'?'#38bd91':'#7895b2';
          L.circleMarker([point.lat,point.lon],{radius:7,color:'#f5fbff',weight:1.5,fillColor:color,fillOpacity:.92}).addTo(layer).bindPopup('<strong>'+escapeHTML(record.title||record.hazard||'Hazard event')+'</strong><br>'+escapeHTML(record.area||'Area not supplied')+'<br>'+escapeHTML(record.hazard||'Event')+' · '+escapeHTML(record.severity||'Level not supplied')+'<br>'+escapeHTML(record.source||'Source not supplied'));
        });
        layer.addTo(state.disasterMap);state.disasterMarkerLayer=layer;
        const points=mapped.map(record=>{const point=disasterEventPoint(record);return [point.lat,point.lon];});
        if(points.length)state.disasterMap.fitBounds(L.latLngBounds(points),{padding:[20,20],maxZoom:5});else state.disasterMap.setView([20.5937,78.9629],3);
        state.disasterMap.invalidateSize();
        if(status)status.textContent=mapped.length+' events have source coordinates and are pinned. '+(matches.length-mapped.length)+' records have no exact coordinates and are not pinned.';
      }
    }
    const visible=matches.slice(0,60);state.disasterVisibleRecords=visible;
    cards.innerHTML=visible.length?visible.map((record,index)=>{
      const point=disasterEventPoint(record),tone=disasterEventTone(record);
      const time=record.issuedAt?new Date(record.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Time not supplied';
      const url=/^https:\/\//i.test(String(record.url||''))?record.url:'https://www.gdacs.org/';
      return '<article class="disaster-event-card"><div class="disaster-card-top"><span class="disaster-type-label">'+escapeHTML(record.hazard||'Event')+'</span><span class="disaster-severity-badge tone-'+tone+'">'+escapeHTML(record.severity||'Level not supplied')+'</span></div>'+
        '<h3>'+escapeHTML(record.title||'Hazard event')+'</h3><p>'+escapeHTML(disasterEventExplanation(record))+'</p>'+
        '<div class="disaster-card-meta"><span>'+escapeHTML(record.area||'Area not supplied')+'</span><span>'+escapeHTML(time)+' IST</span><span>'+escapeHTML(record.source||'Source not supplied')+'</span></div>'+
        '<div class="disaster-card-actions">'+(point?'<button type="button" class="secondary-btn" data-disaster-locate="'+index+'">Locate on map</button>':'<span class="metric-foot">No source coordinates</span>')+'<a class="text-link" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Original source ↗</a></div></article>';
    }).join(''):'<div class="info-strip">No events matched these filters and dates. This is not proof that the area is hazard-free.</div>';
    cards.querySelectorAll('[data-disaster-locate]').forEach(button=>button.addEventListener('click',()=>{
      const record=state.disasterVisibleRecords?.[Number(button.dataset.disasterLocate)],point=disasterEventPoint(record);
      if(point&&state.disasterMap)state.disasterMap.setView([point.lat,point.lon],9);
    }));
  }
  function renderDisasterOfficialAlerts(){
    const node=$('officialHazardMessages');if(!node)return;
    const items=(state.officialAlerts||[]).filter(item=>item.status==='active').sort((a,b)=>(Date.parse(b.issued_at||'')||0)-(Date.parse(a.issued_at||'')||0));
    if(!items.length){node.innerHTML='<div class="info-strip">No active official bulletin is currently stored. Check the issuing authority for the latest update.</div>';return;}
    node.innerHTML=items.slice(0,24).map(item=>{
      const tone=disasterEventTone({severity:item.severity}),time=item.source_sent_at||item.issued_at;
      const message=item.original_message||item.headline||item.description||'The issuer did not provide a message.';
      const url=item.source_url&&/^https:\/\/sachet\.ndma\.gov\.in\//.test(item.source_url)?item.source_url:'https://sachet.ndma.gov.in/';
      return '<article class="disaster-official-card"><div class="disaster-card-top"><strong>'+escapeHTML(item.event_name||item.hazard_type||'Official bulletin')+'</strong><span class="disaster-severity-badge tone-'+tone+'">'+escapeHTML(item.severity||'Level not supplied')+'</span></div>'+
        '<p>'+escapeHTML(message)+'</p><div class="disaster-card-meta"><span>'+escapeHTML(item.affected_area||'Area not supplied')+'</span><span>'+(time?escapeHTML(new Date(time).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}))+' IST':'Time not supplied')+'</span><span>'+escapeHTML(item.source_sender||item.source_agency||'Issuing authority')+'</span></div>'+
        '<a class="text-link" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Original official bulletin ↗</a></article>';
    }).join('');
  }
  async function loadMultiHazards(){
    const status=$('hazardStatus'),rows=$('hazardRows'),sources=$('hazardSources');
    const from=$('hazardFrom')?.value||state.hazardFrom||dateAgo(7),to=$('hazardTo')?.value||state.hazardTo||isoDate(new Date());
    if(from>to){statusToast('Start date must be before end date.',true);return;}
    if(!state.supabase){if(status){status.textContent='SUPABASE NOT CONNECTED';status.className='status-pill off';}return;}
    if(status){status.textContent='CHECKING SOURCES…';status.className='status-pill warn';}
    if(rows)rows.innerHTML='<tr><td colspan="5" class="empty-cell">Retrieving global hazard feeds…</td></tr>';
    try{
      const {data,error}=await state.supabase.functions.invoke('forecastra-multihazard',{body:{mode:'history',from,to}});
      if(error)throw new Error(error.message||'Multi-hazard feed request failed.');
      if(data?.error)throw new Error(data.error);
      state.hazardRecords=Array.isArray(data.records)?data.records:[];
      state.hazardSources=Array.isArray(data.sources)?data.sources:[];
      state.hazardFetchedAt=data.fetchedAt||new Date().toISOString();state.hazardOffline=false;state.hazardFrom=from;state.hazardTo=to;
      try{localStorage.setItem('forecastraHazardCache',JSON.stringify({records:state.hazardRecords,sources:state.hazardSources,fetchedAt:state.hazardFetchedAt}));}catch(e){console.warn('Hazard cache write failed',e);}
      renderHazardRows();renderDisasterEvents();
      if(status){const ok=state.hazardSources.filter(s=>s.ok).length;status.textContent=ok+'/'+state.hazardSources.length+' SOURCES ONLINE';status.className='status-pill '+(ok?'':'off');}
      if(sources)sources.innerHTML=state.hazardSources.map(s=>'<div class="list-row"><span>'+escapeHTML(s.name)+'</span><strong class="'+(s.ok?'':'cyclone-source-error')+'">'+(cycloneSourceStatusLabel(s))+(s.error?' · '+escapeHTML(s.error):'')+'</strong></div>').join('');
    }catch(error){
      console.error('Multi-hazard refresh failed',error);
      try{const cache=JSON.parse(localStorage.getItem('forecastraHazardCache')||'null');if(cache?.records){state.hazardRecords=cache.records;state.hazardSources=cache.sources||[];state.hazardFetchedAt=cache.fetchedAt;state.hazardOffline=true;renderHazardRows();renderDisasterEvents();if(status){status.textContent='OFFLINE · CACHED DATA';status.className='status-pill off';}if(sources)sources.innerHTML='<div class="info-strip warning-strip">Showing previously cached records; live refresh failed.</div>';return;}}catch{}
      if(status){status.textContent='FEED ERROR';status.className='status-pill off';}
      if(rows)rows.innerHTML='<tr><td colspan="5" class="empty-cell">'+escapeHTML(error.message)+'</td></tr>';
    }
  }
  function renderHazardRows(){
    const rows=$('hazardRows');if(!rows)return;const records=state.hazardRecords||[];
    rows.innerHTML=records.length?records.map(r=>'<tr><td><strong>'+escapeHTML(r.title)+'</strong><div class="cyclone-row-sub">'+escapeHTML(r.source)+' · '+escapeHTML(r.hazard)+(r.cachedSnapshot?' · CACHED SNAPSHOT · last seen '+escapeHTML(r.lastSeenAt||'time not supplied'):'')+'</div></td><td>'+escapeHTML(r.severity||'Not specified')+'</td><td>'+escapeHTML(r.area||'Not specified')+'</td><td>'+(r.issuedAt?escapeHTML(new Date(r.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not supplied')+'</td><td><a class="text-link" href="'+escapeHTML(r.url)+'" target="_blank" rel="noopener noreferrer">Source ↗</a></td></tr>').join(''):'<tr><td colspan="5" class="empty-cell">No events returned for this period. This does not establish that no hazard exists.</td></tr>';
    const count=$('hazardRecordCount');if(count)count.textContent=records.length+' records';
  }
  function restoreHazardCache(){try{const c=JSON.parse(localStorage.getItem('forecastraHazardCache')||'null');if(c?.records){state.hazardRecords=c.records;state.hazardSources=c.sources||[];state.hazardFetchedAt=c.fetchedAt;state.hazardOffline=true;}}catch{}}
  async function loadArchive(start, end) {
    const params = new URLSearchParams({ latitude:state.location.lat, longitude:state.location.lon, start_date:start, end_date:end, daily:'temperature_2m_max,temperature_2m_min,precipitation_sum', timezone:'auto' });
    return getJSON(`https://archive-api.open-meteo.com/v1/archive?${params}`);
  }
  function historicalPage() {
    return `${pageHeading('Global Historical Data Archive','Explore the global environmental record, inspect source coverage and verify provider access')}
      <div class="content-card" style="margin-bottom:14px">
        <div class="section-kicker">ARCHIVE SCOPE</div>
        <h3 style="margin:6px 0">Global · 4 Dec 1996 – 4 Dec 2026</h3>
        <p class="metric-foot">The requested 30-year window is a collection target, not a claim that every provider has continuous data for every place and date. Each source below reports its own actual coverage.</p>
        <div class="report-actions" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="primary-btn" id="refreshHistoricalCatalog">Refresh provider catalogue</button>
          <button class="secondary-btn" id="verifyGistempAccess">Verify NASA GISTEMP access</button>
          <button class="secondary-btn" id="loadGistempSeries">Load stored GISTEMP series</button>
        </div>
        <div id="historicalArchiveStatus" class="coverage" style="margin-top:12px">Catalogue is loaded from the FORECASTRA archive service. Stored observations are shown only after a successful ingestion.</div>
      </div>
      <div class="content-card" style="margin-bottom:12px">
        <div class="section-kicker">COMBINED ARCHIVE · EXISTING + GLOBAL</div>
        <h3 style="margin:6px 0">Your existing records stay in place</h3>
        <p class="metric-foot">These are source-table counts verified on 6 Dec 2026. Global, local gridded and station archives have different spatial support and must not be treated as one continuous global dataset.</p>
        <div class="metric-grid" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px">
          <div class="metric-card"><div class="metric-label">GLOBAL CYCLONE TRACKS</div><div class="metric-value">62,910</div><div class="metric-foot">IBTrACS · 1,861 storms</div></div>
          <div class="metric-card"><div class="metric-label">LOCAL WEATHER DAYS</div><div class="metric-value">16,772</div><div class="metric-foot">NASA POWER · Chennai point · 1981–2026</div></div>
          <div class="metric-card"><div class="metric-label">RIVER LEVEL RECORDS</div><div class="metric-value">98,196</div><div class="metric-foot">4 Tamil Nadu stations</div></div>
          <div class="metric-card"><div class="metric-label">INDIA FLOOD EVENTS</div><div class="metric-value">6,876</div><div class="metric-foot">IIT Delhi inventory</div></div>
          <div class="metric-card"><div class="metric-label">MODIS LST RECORDS</div><div class="metric-value">68</div><div class="metric-foot">Terra + Aqua · 2015 archive</div></div>
          <div class="metric-card"><div class="metric-label">ERA5 DAILY VARIABLE VALUES</div><div class="metric-value">12,628</div><div class="metric-foot">Open-Meteo / ECMWF · 2020–2026</div></div>
          <div class="metric-card"><div class="metric-label">GLOBAL CLIMATE MONTHS</div><div class="metric-value">1,762</div><div class="metric-foot">NASA GISTEMP v4 · 1880–2026</div></div>
          <div class="metric-card"><div class="metric-label">CHENNAI TIDE-GAUGE MONTHS</div><div class="metric-value">1,295</div><div class="metric-foot">PSMSL station 205 · 1916–2023</div></div>
        </div>
      </div>
      <div class="content-card" style="margin-bottom:12px">
        <div class="form-grid">
          <div class="field"><label for="historicalCatalogSearch">SEARCH DATASETS</label><input id="historicalCatalogSearch" type="search" placeholder="Search provider, variable or dataset"></div>
          <div class="field"><label for="historicalCatalogFilter">SHOW</label><select id="historicalCatalogFilter"><option value="all">All existing and global sources</option><option value="global">Global coverage</option><option value="regional">Regional / location-specific</option><option value="needs-action">Needs access or review</option><option value="loaded">Already loaded into Supabase</option></select></div>
        </div>
      </div>
      <div id="historicalCatalogGrid" class="metric-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
        <div class="content-card"><div class="coverage">Loading source catalogue…</div></div>
      </div>
      <div class="content-card" style="margin-top:14px">
        <div class="section-kicker">NASA GISTEMP V4 · MONTHLY GLOBAL SERIES</div>
        <h3 style="margin:6px 0">Global land–ocean temperature anomaly</h3>
        <p class="metric-foot">Global aggregate relative to the 1951–1980 baseline. Units are °C. This is not a Chennai temperature series or a local gridded observation.</p>
        <div id="gistempSeriesStatus" class="coverage">1,762 verified NASA GISTEMP v4 monthly records are stored in Supabase. Select “Load stored GISTEMP series” to draw the chart.</div>
        <div class="chart-box"><canvas id="gistempHistoryChart"></canvas></div>
        <div class="metric-foot">Source: NASA GISS GISTEMP v4 · <a class="text-link" href="https://data.giss.nasa.gov/gistemp/" target="_blank" rel="noopener noreferrer">Dataset and citation ↗</a> · <a class="text-link" href="https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv" target="_blank" rel="noopener noreferrer">Official CSV ↗</a></div>
      </div>
      <div class="content-card" style="margin-top:14px">
        <div class="section-kicker">LOCATION-SPECIFIC HISTORICAL WEATHER</div>
        <h3 style="margin:6px 0">Open-Meteo Archive API</h3>
        <p class="metric-foot">This remains a separate location-based historical weather query. Its output is not interchangeable with the global climate datasets above.</p>
        <div class="form-grid"><div class="field"><label for="historyStart">START DATE</label><input id="historyStart" type="date" value="${dateAgo(30)}" max="${dateAgo(6)}"></div><div class="field"><label for="historyEnd">END DATE</label><input id="historyEnd" type="date" value="${dateAgo(6)}" max="${dateAgo(6)}"></div></div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end"><button class="primary-btn" id="loadHistory">Load location history</button></div>
        <div id="historyOutput" style="margin-top:12px">${panel('HISTORICAL DAILY WEATHER','','<div class="coverage">Choose a date range and load the selected coordinate.</div>')}</div>
      </div>
      <div class="content-card" style="margin-top:14px">
        <div class="section-kicker">SECONDARY WEATHER-PROVIDER CHECK</div>
        <h3 style="margin:6px 0">Visual Crossing · recent daily history</h3>
        <p class="metric-foot">Compare a second provider’s last 30 days of daily temperature, rainfall and wind for the selected coordinates. This is a separate historical source, not a replacement for the Open-Meteo archive.</p>
        <div class="report-actions" style="margin-top:10px"><button class="secondary-btn" id="loadVisualHistory">Load Visual Crossing history</button></div>
        <div id="visualHistoryOutput" style="margin-top:12px"><div class="coverage">Load only when needed. The provider key is kept server-side in Supabase.</div></div>
      </div>`;
  }
  let historicalCatalogCache = [];
  let historicalCatalogCheckedAt = null;
  function historicalDatasetCard(dataset) {
    const status = String(dataset.status || 'catalogued').replace(/_/g,' ').toUpperCase();
    const range = dataset.temporal_start ? (dataset.temporal_start + ' → ' + (dataset.temporal_end || 'latest available / not yet checked')) : 'Provider range varies / not confirmed';
    const units = dataset.units && typeof dataset.units === 'object' ? Object.entries(dataset.units).map(([k,v]) => k + ': ' + v).join(' · ') : 'See provider metadata';
    const auth = dataset.requires_auth ? 'Authentication required' : 'No API key listed';
    const license = dataset.license_name || 'Check product licence';
    const meta = dataset.metadata && typeof dataset.metadata === 'object' ? dataset.metadata : {};
    const count = Number(meta.record_count || 0);
    const countLabel = count > 0 ? count.toLocaleString() + ' records already in Supabase' : (dataset.dataset_key === 'nasa-gistemp-v4' ? 'Catalogue only · no observations imported yet' : 'No ingested row count recorded');
    const coverage = String(dataset.spatial_coverage || 'Coverage not specified');
    const isGlobal = /global/i.test(coverage);
    return `<article class="content-card">
      <div class="section-kicker">${escapeHTML(dataset.provider || 'Provider')} · ${escapeHTML(dataset.data_type || 'Environmental data')}</div>
      <h3 style="margin:7px 0">${escapeHTML(dataset.title || dataset.dataset_key)}</h3>
      <p class="metric-foot">${escapeHTML(dataset.description || '')}</p>
      <div class="coverage"><strong>Spatial coverage:</strong> ${escapeHTML(coverage)}<br><strong>Time coverage:</strong> ${escapeHTML(range)}<br><strong>Resolution:</strong> ${escapeHTML(dataset.temporal_resolution || 'Product-dependent')}<br><strong>Units:</strong> ${escapeHTML(units)}<br><strong>Access:</strong> ${escapeHTML(auth)}<br><strong>Licence:</strong> ${escapeHTML(license)}<br><strong>Status:</strong> ${escapeHTML(status)}</div>
      <div class="metric-foot" style="margin-top:8px"><strong>${escapeHTML(countLabel)}</strong>${meta.event_count ? ' · ' + Number(meta.event_count).toLocaleString() + ' events' : ''}</div>
      <div class="report-actions" style="margin-top:10px"><a class="text-link" href="${escapeHTML(dataset.source_url || '#')}" target="_blank" rel="noopener noreferrer">Provider page ↗</a> ${dataset.access_url ? `<a class="text-link" href="${escapeHTML(dataset.access_url)}" target="_blank" rel="noopener noreferrer">Data access ↗</a>` : ''}</div>
      ${dataset.citation ? `<p class="metric-foot" style="margin-top:8px">Citation: ${escapeHTML(dataset.citation)}</p>` : ''}
    </article>`;
  }
  function renderHistoricalCatalog() {
    const grid = $('historicalCatalogGrid');
    if (!grid) return;
    const query = String($('historicalCatalogSearch')?.value || '').trim().toLowerCase();
    const filter = String($('historicalCatalogFilter')?.value || 'all');
    const filtered = historicalCatalogCache.filter(dataset => {
      const meta = dataset.metadata && typeof dataset.metadata === 'object' ? dataset.metadata : {};
      const coverage = String(dataset.spatial_coverage || '');
      const global = /global/i.test(coverage);
      const loaded = Number(meta.record_count || 0) > 0;
      const needsAction = ['auth_required','catalogued','error'].includes(String(dataset.status || ''));
      const searchable = [dataset.provider,dataset.title,dataset.description,dataset.data_type,dataset.dataset_key,JSON.stringify(dataset.variables || [])].join(' ').toLowerCase();
      if (query && !searchable.includes(query)) return false;
      if (filter === 'global' && !global) return false;
      if (filter === 'regional' && global) return false;
      if (filter === 'needs-action' && !needsAction) return false;
      if (filter === 'loaded' && !loaded) return false;
      return true;
    });
    grid.innerHTML = filtered.length ? filtered.map(historicalDatasetCard).join('') : '<div class="content-card"><div class="coverage">No datasets match this filter.</div></div>';
  }
  async function loadHistoricalCatalog() {
    const status = $('historicalArchiveStatus');
    if (status) status.textContent = 'Checking FORECASTRA catalogue service…';
    try {
      const response = await fetch('https://jmwvpdpefpwybmgrywnt.supabase.co/functions/v1/forecastra-historical-data?action=catalog', {headers:{'Accept':'application/json','apikey':state.config.supabaseAnonKey||''}});
      const payload = await response.json();
      if (!response.ok || !Array.isArray(payload.datasets)) throw new Error(payload.error || 'Catalogue request failed (HTTP ' + response.status + ')');
      historicalCatalogCache = payload.datasets;
      historicalCatalogCheckedAt = payload.checkedAt || new Date().toISOString();
      renderHistoricalCatalog();
      refreshPageQualityNotice();
      if (status) status.textContent = payload.count + ' existing and global source records · Catalogue checked ' + new Date(payload.checkedAt).toLocaleString() + '. "Records already in Supabase" is shown only where a real source-table count was recorded.';
    } catch(error) {
      if (status) status.textContent = 'Could not load the archive catalogue: ' + error.message + '. Check the Supabase Edge Function and public read access.';
    }
  }
  async function verifyGistempProvider() {
    const status = $('historicalArchiveStatus');
    if (status) status.textContent = 'Checking NASA GISS CSV endpoint…';
    try {
      const response = await fetch('https://jmwvpdpefpwybmgrywnt.supabase.co/functions/v1/forecastra-historical-data?action=verify-gistemp', {headers:{'Accept':'application/json','apikey':state.config.supabaseAnonKey||''}});
      const payload = await response.json();
      if (!response.ok || !payload.reachable) throw new Error(payload.error || ('NASA GISS endpoint returned HTTP ' + (payload.httpStatus || response.status)));
      if (status) status.textContent = 'NASA GISS provider endpoint reachable · HTTP ' + payload.httpStatus + ' · ' + payload.bytesReceived + ' bytes · checked ' + new Date(payload.checkedAt).toLocaleString() + '. This verifies access only; it does not mean the data has been stored.';
    } catch(error) {
      if (status) status.textContent = 'NASA GISTEMP live verification failed: ' + error.message;
    }
  }
  async function loadGistempObservations() {
    const status = $('gistempSeriesStatus');
    if (status) status.textContent = 'Checking Supabase for ingested monthly observations…';
    try {
      if (!state.supabase) throw new Error('Supabase public client is not configured in FORECASTRA.');
      const {data,error} = await state.supabase.from('historical_climate_observations')
        .select('observed_at,value,unit').eq('dataset_key','nasa-gistemp-v4')
        .eq('region_key','global').eq('variable','global_mean_surface_temperature_anomaly')
        .order('observed_at',{ascending:true}).limit(2500);
      if (error) throw error;
      if (!Array.isArray(data) || !data.length) {
        if (status) status.textContent = 'No stored GISTEMP values were returned. The verified archive is queried by dataset key and will not be replaced by a reference image.';
        return;
      }
      if (status) status.textContent = data.length + ' stored monthly observations · NASA GISTEMP v4 · global aggregate · °C relative to 1951–1980. Latest stored month: ' + data[data.length-1].observed_at.slice(0,7);
      chart('gistempHistoryChart','line',data.map(row=>row.observed_at.slice(0,7)),[{label:'Global temperature anomaly (°C)',data:data.map(row=>row.value),borderColor:'#2abbdc',pointRadius:0,tension:0.15}]);
    } catch(error) {
      if (status) status.textContent = 'Could not read stored GISTEMP observations: ' + error.message;
    }
  }
  const HISTORICAL_TOPIC_CONFIG = {
    'Global Climate': {
      title:'Global Climate Archive',
      subtitle:'How Earth’s climate changes over decades — with real records and clearly labelled estimates',
      intro:'Climate is the long-term pattern of temperature, rainfall and other conditions. A single hot day is weather; a multi-decade pattern is climate. This workspace separates the global temperature-anomaly record from local point estimates and model reanalysis.',
      image:'https://svs.gsfc.nasa.gov/vis/a000000/a005600/a005603/Map_HD_2025.png',
      imageAlt:'NASA global surface temperature anomaly map for 2025 relative to 1951–1980',
      imageCaption:'NASA global temperature anomaly visualisation for 2025. Redder areas are warmer than the 1951–1980 reference period; this is an explanatory map, not a live temperature image.',
      imageCredit:'NASA Scientific Visualization Studio · GISTEMP',
      imageLink:'https://svs.gsfc.nasa.gov/5603/',
      keys:['nasa-gistemp-v4','era5-hourly-single-levels','nasa-power-chennai-daily'],
      explainers:[
        {title:'What does it measure?',text:'Global temperature anomaly describes how much a period differs from a long-term reference average. It is not the same as the actual air temperature in Chennai or at a single weather station.'},
        {title:'How is it produced?',text:'GISTEMP combines land-station observations with sea-surface temperature analysis. ERA5 is a reanalysis: observations are combined with a weather model to create a consistent gridded estimate.'},
        {title:'How should I read it?',text:'Check the baseline, time interval, unit and spatial coverage first. A positive anomaly means warmer than the reference period; it does not mean every place warmed by that exact amount.'},
        {title:'What are its limits?',text:'Global averages hide regional differences. Recent months can be revised as late station and ocean reports arrive. Short daily records cannot establish a climate trend.'}
      ],
      charts:[{id:'topicClimateAnomalyChart',title:'Global monthly temperature anomaly',description:'Stored monthly NASA GISTEMP v4 global land–ocean anomalies are plotted from 1880 onward; the series is separate from Chennai point data.',empty:'No GISTEMP monthly observations are stored yet. The NASA map above is a reference visual, not a substitute for the missing time series.'},{id:'topicClimateLocalChart',title:'Existing Chennai weather history',description:'Monthly mean temperature from the existing NASA POWER point series. This is location-specific gridded data, not a global climate average.',empty:'No Chennai historical weather rows are available from Supabase.'}]
    },
    'Global Rainfall': {
      title:'Global Precipitation Archive',
      subtitle:'Understand where rain is estimated, how satellite rainfall works and what the measurements mean',
      intro:'Rainfall changes across seasons, continents and ocean regions. Satellites estimate precipitation by observing cloud and precipitation signals; reanalysis combines observations with a model. Neither should be labelled as a direct rain-gauge measurement.',
      image:'https://svs.gsfc.nasa.gov/vis/a000000/a005200/a005241/IMERG_Mar_print.jpg',
      imageAlt:'NASA GPM IMERG March average precipitation climatology map',
      imageCaption:'NASA GPM IMERG V07B March precipitation climatology, calculated from January 2001–December 2022. It is a long-term monthly climatology, not today’s rainfall.',
      imageCredit:'NASA Global Precipitation Measurement Mission · IMERG',
      imageLink:'https://gpm.nasa.gov/data/imerg/precipitation-climatology',
      keys:['nasa-gpm-imerg','era5-hourly-single-levels','nasa-power-chennai-daily'],
      explainers:[
        {title:'What is precipitation?',text:'Precipitation includes rain, snow, sleet and other water that falls from the atmosphere. FORECASTRA must identify whether a product measures rain only or total precipitation.'},
        {title:'How does IMERG work?',text:'IMERG combines measurements from multiple satellite microwave sensors and infrared information to estimate precipitation on a grid. Its half-hourly fields have a nominal 0.1° grid.'},
        {title:'What do the units mean?',text:'A precipitation rate in mm/hour is a rate. An accumulated depth in mm is the amount over a defined period. Do not compare them without converting over the correct time interval.'},
        {title:'What can affect it?',text:'Satellite retrievals can be uncertain over snow, ice, complex terrain and light rain. IMERG Early, Late and Final runs have different latency and input data.'},
        {title:'Choose the correct IMERG run',text:'Early Run is the low-latency estimate (minimum about 4 hours); Late Run adds later-arriving information (minimum about 12 hours and commonly described around 14 hours); Final Run incorporates monthly gauge data and is preferred by NASA for research (about 3.5 months latency). Keep run, version and units in the data provenance so different streams are never mixed.'}
      ],
      charts:[{id:'topicGlobalRainChart',title:'Global IMERG time series',description:'This graph will plot actual IMERG V07B precipitation-rate or accumulation values only after a named run and region are ingested. The climatology image above is a historical reference, not a current rainfall series.',empty:'No GPM IMERG observations are ingested. The catalogue requires NASA Earthdata access, has not been verified, and has no last-ingested timestamp. This graph is intentionally empty rather than fabricated.'},{id:'topicLocalRainChart',title:'Existing Chennai monthly rainfall',description:'Monthly totals calculated from the already stored NASA POWER daily precipitation field at the Chennai reference coordinate.',empty:'No Chennai historical rainfall rows are available from Supabase.'}]
    },
    'Ocean & Sea Level': {
      title:'Ocean & Sea-Level Archive',
      subtitle:'Explore sea-surface temperature, changing sea level and the difference between ocean products',
      intro:'The ocean stores and moves heat, affects weather and responds to long-term climate change. Sea-surface temperature maps, ocean reanalysis and tide-gauge records describe different parts of the system and must not be mixed as if they were the same measurement.',
      image:'https://www.star.nesdis.noaa.gov/pub/socd/mecb/crw/data/5km/v3.1_op/image_browse/daily/sst/png/2021/coraltemp_v3.1_global_20210219.png',
      imageAlt:'NOAA Coral Reef Watch global sea surface temperature map from 19 February 2021',
      imageCaption:'NOAA Coral Reef Watch CoralTemp global SST image, 19 February 2021. This is a separate NOAA product used as a visual example; it is not the OISST record itself.',
      imageCredit:'NOAA Coral Reef Watch · CoralTemp v3.1',
      imageLink:'https://www.star.nesdis.noaa.gov/pub/socd/mecb/crw/data/5km/v3.1_op/image_browse/daily/sst/png/2021/',
      keys:['noaa-oisst-v2-1','copernicus-marine-global','psmsl-chennai-205'],
      explainers:[
        {title:'Sea-surface temperature',text:'OISST is a daily 0.25° global analysis that blends satellite, ship, buoy and Argo observations. It fills grid gaps through interpolation, so every grid cell is not an individual thermometer reading.'},
        {title:'Sea level',text:'Tide gauges measure water level at a coast relative to a local datum. Satellite altimetry estimates sea-surface height over broad ocean areas. Their reference frames and corrections differ.'},
        {title:'Read the units',text:'SST is usually °C. Sea-level height is usually metres or millimetres relative to a named datum. A value without a station identity or datum is not suitable for a local sea-level conclusion.'},
        {title:'Safety boundary',text:'Historical ocean datasets and modelled waves are not tsunami warnings. Never use this research page to decide whether a coast is safe or whether to evacuate; follow INCOIS and local authorities.'}
      ],
      charts:[{id:'topicOceanSstChart',title:'Global daily sea-surface temperature',description:'A data-driven chart will be added when OISST values are ingested. The illustrative NOAA image above is not plotted as data.',empty:'NOAA OISST is registered but its daily grid has not yet been imported.'},{id:'topicSeaLevelChart',title:'Chennai tide-gauge history · PSMSL 205',description:'Monthly Revised Local Reference sea level from the identified Chennai gauge. Missing months are preserved as gaps.',empty:'Chennai PSMSL station 205 is now stored in Supabase; the graph reads the 1,295 monthly source rows and leaves missing months blank.'}]
    },
    'Air Quality': {
      title:'Air Quality Intelligence & Archive',
      subtitle:'Live CAMS model estimates plus historical ground-sensor evidence when imported',
      intro:'Air quality is measured using instruments that detect particles and gases. Ground sensors can measure pollutant concentrations near people; satellites often observe atmospheric columns or related properties such as aerosol optical depth. These measurements are related, but they are not interchangeable.',
      image:'https://svs.gsfc.nasa.gov/vis/a030000/a031100/a031100/australia_fire_smoke_print.jpg',
      imageAlt:'NASA global aerosol and smoke transport visualisation on 8 January 2020',
      imageCaption:'NASA global aerosol visualisation associated with Australian wildfire smoke, 8 January 2020. Aerosol optical depth describes particles through an atmospheric column, not street-level PM2.5.',
      imageCredit:'NASA Scientific Visualization Studio',
      imageLink:'https://svs.gsfc.nasa.gov/31100/',
      keys:['openaq-measurements'],
      explainers:[
        {title:'What is PM2.5?',text:'PM2.5 refers to airborne particles with an aerodynamic diameter of 2.5 micrometres or less. Ground monitors commonly report their concentration in µg/m³.'},
        {title:'What about gases?',text:'NO₂, O₃, SO₂ and CO are different gases. Each has its own measurement method and unit. Preserve the unit provided by the original sensor instead of assuming all providers report the same unit.'},
        {title:'Ground sensors versus satellites',text:'Ground monitors sample air at a particular place. Satellite aerosol products measure how the atmosphere affects light through a vertical column. A satellite AOD value is not a direct surface PM2.5 concentration.'},
        {title:'Coverage and uncertainty',text:'Station networks have gaps, different instruments and different reporting schedules. Missing measurements do not mean clean air. Check calibration, averaging period, unit and station metadata.'}
      ],
      charts:[{id:'topicAirStationsChart',title:'Measured pollutant history',description:'This graph will use original sensor measurements after OpenAQ records are imported, preserving pollutant and sensor units.',empty:'No OpenAQ station measurements are stored in FORECASTRA yet. The NASA aerosol image is explanatory context, not a ground-level pollution chart.'},{id:'topicAirCoverageChart',title:'Monitoring network coverage',description:'A coverage chart will appear after station and sensor metadata have been imported.',empty:'No station coverage summary has been ingested yet.'}]
    },
    'Earth Observation': {
      title:'Earth Observation Archive',
      subtitle:'See how satellites observe land and water with radar, optical and thermal instruments',
      intro:'Earth observation satellites collect images at particular acquisition times. Radar can observe through many cloud conditions; optical imagery shows reflected light but clouds can hide the surface; thermal sensors estimate surface temperature under valid retrieval conditions. Each product has different limitations.',
      image:'https://www.eoportal.org/api/cms/documents/163813/5510154/S1-2019_AutoC.jpeg',
      imageAlt:'Copernicus Sentinel-1 radar composite showing flood recession near Beira, Mozambique, March 2019',
      imageCaption:'Sentinel-1 radar composite from 13, 19 and 25 March 2019, showing flood recession near Beira, Mozambique. Colours represent radar-change information, not a natural-colour photograph.',
      imageCredit:'Copernicus Sentinel-1 · eoPortal case study',
      imageLink:'https://www.eoportal.org/satellite-missions/copernicus-sentinel-1-2019',
      secondaryImage:'https://remotesensing.vito.be/sites/remotesensing/files/styles/4_3_small/public/media/image%20%284%29.png?itok=yta1zbNM',
      secondaryAlt:'Sentinel-2 optical satellite image of agricultural fields',
      secondaryCaption:'Sentinel-2 optical imagery example. Clouds and viewing conditions affect which acquisitions are usable.',
      secondaryCredit:'VITO Remote Sensing · Copernicus Land Monitoring',
      secondaryLink:'https://remotesensing.vito.be/services/copernicus-land-monitoring-service-hr-vpp',
      keys:['sentinel-1-archive','sentinel-2-archive','nasa-modis-lst-local-tile','modis-vegetation-import-review'],
      explainers:[
        {title:'Radar: Sentinel-1',text:'Synthetic Aperture Radar sends microwave pulses and measures the returned signal. Changes between acquisitions can reveal flooding or surface changes, including in many cloudy conditions.'},
        {title:'Optical: Sentinel-2',text:'Optical sensors measure reflected sunlight in different spectral bands. Vegetation indices such as NDVI are calculated from selected bands; clouds, shadows and atmospheric effects matter.'},
        {title:'Thermal: MODIS',text:'Land-surface temperature is retrieved from thermal infrared measurements. It is not the same as 2-metre air temperature and cloudy or invalid pixels must be excluded using product quality flags.'},
        {title:'Acquisition timing',text:'A satellite archive is not a continuous video. Revisit intervals, orbit tracks, cloud cover, swath geometry and processing versions create gaps. Always show acquisition date and product ID.'}
      ],
      charts:[{id:'topicModisChart',title:'MODIS land-surface temperature · Terra and Aqua',description:'Daily summary values are converted from Kelvin to °C for readability. The archive is short (November–December 2015) and its day/night quality flags are missing, so the plotted values are exploratory rather than QA-screened.',empty:'No stored MODIS thermal values were returned.'},{id:'topicModisVegetationChart',title:'MODIS vegetation indexes · NDVI and EVI',description:'The graph shows the imported 16-day composite means for one MODIS tile. NDVI and EVI are unitless vegetation indexes; higher positive values generally indicate greener vegetation, but they are not direct measurements of biomass or plant health. The tile/location identity conflict means this is not a validated Chennai series.',empty:'No imported vegetation summary rows were returned.'},{id:'topicModisVegetationQaChart',title:'MODIS vegetation pixel-quality coverage',description:'Percent of pixels in each imported composite marked as passing the product QA filter. High QA coverage describes the imported product quality flag; it does not resolve the geographic identity warning.',empty:'No vegetation QA percentage values were imported.'},{id:'topicSentinelChart',title:'Sentinel-1 / Sentinel-2 acquisition history',description:'No Sentinel acquisition records are stored yet. Source registration alone is not an ingested acquisition or image asset.',empty:'0 verified Sentinel-1/2 acquisitions are stored. No timeline is drawn until real catalogue acquisitions are imported.'}]
    }
  };

  function airQualityLivePanelMarkup(){
    const data=state.airQuality,current=data?.current||{};
    const aqi=Number(current.us_aqi);
    const band=!Number.isFinite(aqi)?'Unavailable':aqi<=50?'Good':aqi<=100?'Moderate':aqi<=150?'Unhealthy for sensitive groups':aqi<=200?'Unhealthy':aqi<=300?'Very unhealthy':'Hazardous';
    const status=state.airQualityError?'Model estimate unavailable for this location.':data?'Retrieved '+new Date(state.airQualityFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST · valid '+(current.time||'time not supplied'):'Loading current model estimate…';
    return '<section class="archive-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">CURRENT LOCATION · CAMS MODEL</div><h2>Live air-quality estimate</h2><p>Modelled pollutant concentrations and US AQI for the selected coordinate; not a CPCB ground-monitor reading.</p></div><button class="secondary-btn" id="refreshAirQuality" type="button">↻ Refresh estimate</button></div><div class="info-strip" id="airQualityStatus">'+escapeHTML(status)+'</div><div class="metric-grid" id="airQualityMetrics">'+metric('US AQI',Number.isFinite(aqi)?String(Math.round(aqi)):'—','',band+' · model estimate')+metric('PM2.5',num(current.pm2_5),'µg/m³','Fine particulate matter')+metric('PM10',num(current.pm10),'µg/m³','Coarse particulate matter')+metric('OZONE',num(current.ozone),'µg/m³','O₃ model concentration')+metric('NITROGEN DIOXIDE',num(current.nitrogen_dioxide),'µg/m³','NO₂ model concentration')+metric('SULPHUR DIOXIDE',num(current.sulphur_dioxide),'µg/m³','SO₂ model concentration')+'</div><div class="chart-box"><canvas id="airQualityHourlyChart" aria-label="Hourly modelled PM2.5 and PM10 forecast"></canvas></div><p class="metric-foot">Source: Open-Meteo Air Quality API · Copernicus CAMS global model for this region. US AQI scale is displayed explicitly; this is not the Indian CPCB AQI. Model grid resolution and forecast availability vary by region.</p></section>';
  }

  function historicalTopicPage(page) {
    const config = HISTORICAL_TOPIC_CONFIG[page];
    if (!config) return historicalPage();
    const secondaryImage = config.secondaryImage
      ? '<figure class="archive-gallery-card"><img src="' + escapeHTML(config.secondaryImage) + '" alt="' + escapeHTML(config.secondaryAlt) + '" loading="lazy" ><figcaption>' + escapeHTML(config.secondaryCaption) + ' <a href="' + escapeHTML(config.secondaryLink) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(config.secondaryCredit) + ' ↗</a></figcaption></figure>'
      : '';
    const explainers = config.explainers.map((item,index) =>
      '<article class="archive-explainer"><span class="archive-step">0' + (index+1) + '</span><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.text) + '</p></article>'
    ).join('');
    const airQualityPanel = page === 'Air Quality' ? airQualityLivePanelMarkup() : '';
    const charts = config.charts.map(item =>
      '<section class="content-card archive-chart-card"><div class="archive-chart-heading"><div><div class="eyebrow">DATA GRAPH</div><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.description) + '</p></div></div><div class="chart-box"><canvas id="' + escapeHTML(item.id) + '"></canvas></div><div class="archive-chart-status" id="' + escapeHTML(item.id) + 'Status">' + escapeHTML(item.empty) + '</div></section>'
    ).join('');
    return pageHeading(config.title,config.subtitle) +
      '<div class="archive-topic">' +
        '<section class="archive-hero">' +
          '<div class="archive-hero-copy"><div class="archive-eyebrow"><span class="archive-eyebrow-dot"></span> FORECASTRA · SCIENTIFIC DATA WORKSPACE</div><h2>' + escapeHTML(config.title) + '</h2><p>' + escapeHTML(config.intro) + '</p><div class="archive-hero-actions"><button class="primary-btn" type="button" id="refreshTopicArchive">Refresh dataset status</button><button class="secondary-btn" type="button" id="openFullHistoricalArchive">Full archive catalogue</button></div><div id="topicArchiveStatus" class="archive-source-status" role="status" aria-live="polite">Checking registered sources…</div></div>' +
          '<figure class="archive-hero-visual"><img src="' + escapeHTML(config.image) + '" alt="' + escapeHTML(config.imageAlt) + '" loading="eager" ><figcaption><span>' + escapeHTML(config.imageCaption) + '</span><a href="' + escapeHTML(config.imageLink) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(config.imageCredit) + ' ↗</a></figcaption></figure>' +
        '</section>' +
        airQualityPanel +
        '<section class="archive-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">UNDERSTAND THE SCIENCE</div><h2>What this data actually tells us</h2><p>Explanations for the measurements, collection methods, units and limitations.</p></div></div><div class="archive-explainer-grid">' + explainers + '</div></section>' +
        '<section class="archive-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">EVIDENCE AND TRENDS</div><h2>Relevant graphs</h2><p>Only actual records stored in FORECASTRA are plotted. Missing datasets are clearly identified.</p></div></div><div class="archive-chart-grid">' + charts + '</div></section>' +
        '<section class="archive-section archive-daily-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">DAY-BY-DAY EVIDENCE</div><h2>Daily history and year-on-year comparison</h2><p>Load actual daily historical records for the selected FORECASTRA location and compare them with the same calendar dates one year earlier.</p></div></div><div class="archive-daily-controls"><label>Start date <input type="date" id="topicDailyStart" value="' + dateAgo(13) + '"></label><label>End date <input type="date" id="topicDailyEnd" value="' + dateAgo(7) + '"></label><button class="primary-btn" type="button" id="loadTopicDaily">Load daily comparison</button></div><div class="info-strip" id="topicDailyStatus">Historical archive data loads on request. Recent dates may not yet be published.</div><div class="chart-box"><canvas id="topicDailyCompareChart"></canvas></div><div class="station-table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Mean temp.</th><th>Rain</th><th>Previous-year temp.</th><th>Previous-year rain</th></tr></thead><tbody id="topicDailyRows"><tr><td colspan="5">Choose a date range and load the records.</td></tr></tbody></table></div><p class="muted">Source: Open-Meteo Historical Weather API (ERA5/ERA5-Land reanalysis). Gridded estimates, not direct station observations. Same month/day in the previous year is used for comparison.</p></section>' +
        '<section class="archive-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">SATELLITE AND SCIENTIFIC IMAGERY</div><h2>See the observations</h2><p>Reference imagery helps explain the instruments and phenomena. Each caption identifies the source, date and whether the visual is illustrative or a live data layer.</p></div></div><div class="archive-gallery-grid">' + secondaryImage + '</div></section>' +
        '<section class="archive-section"><div class="archive-section-heading"><div><div class="archive-eyebrow">DATA SOURCES</div><h2>Registered providers and datasets</h2><p>Coverage and import state come from the FORECASTRA Supabase catalogue.</p></div></div><div id="topicDatasetGrid" class="archive-dataset-grid"><article class="content-card"><div class="coverage">Loading source records…</div></article></div></section>' +
        '<section class="archive-note"><strong>Scientific integrity:</strong> a source catalogue entry, provider image or successful API check is not proof that historical measurements have been downloaded. The page will not invent a chart when records are missing.</section>' +
      '</div>';
  }

  function setArchiveChartMessage(id,message,isWarning=false) {
    const status = $(id+'Status');
    if (status) {
      status.textContent = message;
      status.classList.toggle('warning-strip',Boolean(isWarning));
    }
  }

  async function loadMonthlyWeatherRows() {
    if (!state.supabase) throw new Error('Supabase is not configured in this browser.');
    // PostgREST caps an individual response; page through the full daily archive.
    const rows = [];
    const pageSize = 1000;
    const maximumRows = 25000;
    for (let offset = 0; offset < maximumRows; offset += pageSize) {
      const {data,error} = await state.supabase.from('historical_weather')
        .select('observation_date,temperature_mean_c,temperature_max_c,temperature_min_c,precipitation_mm_day,source_dataset')
        .order('observation_date',{ascending:true})
        .range(offset,offset+pageSize-1);
      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) break;
      rows.push(...data);
      if (data.length < pageSize) break;
    }
    return rows;
  }

  function monthlyAggregate(rows,field,mode) {
    const groups = new Map();
    rows.forEach(row => {
      const rawValue = row[field];
      const value = rawValue===null||rawValue===undefined||rawValue===''?NaN:Number(rawValue);
      if (!row.observation_date || !Number.isFinite(value)) return;
      const month = String(row.observation_date).slice(0,7);
      if (!groups.has(month)) groups.set(month,{sum:0,count:0});
      const group = groups.get(month);
      group.sum += value;
      group.count += 1;
    });
    const keys = [...groups.keys()].sort();
    return {labels:keys,values:keys.map(key => mode==='sum' ? groups.get(key).sum : groups.get(key).sum/groups.get(key).count)};
  }

  async function loadHistoricalTopicGraphs(page) {
    if (!state.supabase) {
      Object.values(HISTORICAL_TOPIC_CONFIG[page].charts).forEach(item=>setArchiveChartMessage(item.id,'Supabase is not configured; no stored records can be plotted.',true));
      return;
    }
    try {
      if (page === 'Global Climate') {
        // The global NASA and local Chennai NASA series are independent. Do not
        // let one failed query suppress the other chart.
        try {
          const {data,error} = await state.supabase.from('historical_climate_observations')
            .select('observed_at,value,unit').eq('dataset_key','nasa-gistemp-v4')
            .eq('region_key','global').eq('variable','global_mean_surface_temperature_anomaly')
            .order('observed_at',{ascending:true}).limit(2500);
          if (error) throw error;
          if (Array.isArray(data) && data.length) {
            const ordered=data.filter(row=>row.observed_at&&row.value!==null&&Number.isFinite(Number(row.value)));
            chart('topicClimateAnomalyChart','line',ordered.map(row=>String(row.observed_at).slice(0,7)),[{label:'Global temperature anomaly (°C)',data:ordered.map(row=>Number(row.value)),borderColor:'#ff8b68',pointRadius:0,tension:.18}],{scales:{y:{title:{display:true,text:'Anomaly (°C)'},ticks:{color:'#90a4b8'}}}});
            setArchiveChartMessage('topicClimateAnomalyChart',ordered.length+' stored NASA GISTEMP v4 observations · baseline 1951–1980 · '+String(ordered[0]?.observed_at||'').slice(0,7)+' to '+String(ordered[ordered.length-1]?.observed_at||'').slice(0,7)+'.');
          } else {
            chart('topicClimateAnomalyChart','line',[],[]);
            setArchiveChartMessage('topicClimateAnomalyChart','No valid NASA GISTEMP monthly observations are stored yet. The NASA map is a reference image, not a replacement for the time series.',false);
          }
        } catch(error) {
          chart('topicClimateAnomalyChart','line',[],[]);
          setArchiveChartMessage('topicClimateAnomalyChart','NASA GISTEMP series unavailable: '+error.message+'. The local NASA POWER graph is still checked independently.',true);
        }
        try {
          const weather = await loadMonthlyWeatherRows();
          const monthly = monthlyAggregate(weather,'temperature_mean_c','mean');
          if (monthly.labels.length) {
            chart('topicClimateLocalChart','line',monthly.labels,[{label:'Chennai monthly mean temperature (°C) · NASA POWER',data:monthly.values,borderColor:'#43c3e2',pointRadius:0,tension:.2}],{scales:{y:{title:{display:true,text:'Temperature (°C)'},ticks:{color:'#90a4b8'}}}});
            setArchiveChartMessage('topicClimateLocalChart',weather.length+' daily NASA POWER rows grouped into '+monthly.labels.length+' monthly means · Chennai reference coordinate · gridded data, not a station thermometer.');
          } else {
            chart('topicClimateLocalChart','line',[],[]);
            setArchiveChartMessage('topicClimateLocalChart','No Chennai NASA POWER historical weather rows were found.',false);
          }
        } catch(error) {
          chart('topicClimateLocalChart','line',[],[]);
          setArchiveChartMessage('topicClimateLocalChart','NASA POWER Chennai series unavailable: '+error.message+'. The global GISTEMP graph is checked independently.',true);
        }
      }
      if (page === 'Global Rainfall') {
        setArchiveChartMessage('topicGlobalRainChart','No GPM IMERG values are stored in FORECASTRA. The source catalogue is auth_required, last_verified_at and last_ingested_at are empty, and no IMERG observation table exists. NASA lists V07B Early (minimum 4 h), Late (minimum 12 h / commonly about 14 h) and Final (about 3.5 months) products. The March 2001–2022 image is climatology only; the separate Chennai chart below is NASA POWER, not IMERG.',true);
        const weather = await loadMonthlyWeatherRows();
        const monthly = monthlyAggregate(weather,'precipitation_mm_day','sum');
        if (monthly.labels.length) {
          chart('topicLocalRainChart','bar',monthly.labels,[{label:'Chennai monthly precipitation total (mm) · NASA POWER',data:monthly.values,backgroundColor:'rgba(50,181,220,.62)',borderColor:'#32b5dc',borderWidth:1}],{scales:{y:{beginAtZero:true,title:{display:true,text:'Monthly precipitation (mm)'},ticks:{color:'#90a4b8'}}}});
          setArchiveChartMessage('topicLocalRainChart',weather.length+' existing daily rows summed into '+monthly.labels.length+' monthly totals · Chennai reference coordinate · not global IMERG.');
        } else setArchiveChartMessage('topicLocalRainChart','No Chennai rainfall records were found.',false);
      }
      if (page === 'Ocean & Sea Level') {
        // NOAA OISST and Chennai PSMSL are independent measurements. Load them
        // separately so an SST failure never suppresses the tide-gauge history.
        try {
          const oisstRows=[];
          const pageSize=1000;
          for(let offset=0;offset<5000;offset+=pageSize){
            const {data,error}=await state.supabase.from('historical_climate_observations')
              .select('observed_at,value')
              .eq('dataset_key','noaa-oisst-v2-1')
              .eq('region_key','chennai_nearshore_cell_13.125_80.375')
              .eq('variable','sea_surface_temperature')
              .order('observed_at',{ascending:true})
              .range(offset,offset+pageSize-1);
            if(error)throw error;
            if(!Array.isArray(data)||!data.length)break;
            oisstRows.push(...data);
            if(data.length<pageSize)break;
          }
          const validOisst=oisstRows.filter(row=>row.observed_at&&row.value!==null&&row.value!==undefined&&Number.isFinite(Number(row.value)));
          if(validOisst.length){
            const labels=oisstRows.map(row=>String(row.observed_at).slice(0,10));
            const values=oisstRows.map(row=>row.value===null||row.value===undefined||!Number.isFinite(Number(row.value))?null:Number(row.value));
            chart('topicOceanSstChart','line',labels,[{
              label:'NOAA OISST v2.1 · Chennai-nearshore 0.25° cell (°C)',
              data:values,borderColor:'#45b9d6',pointRadius:0,tension:.08,spanGaps:false
            }],{scales:{y:{title:{display:true,text:'Sea-surface temperature (°C)'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:10}}}});
            const missingOisst=oisstRows.length-validOisst.length;
            setArchiveChartMessage('topicOceanSstChart',validOisst.length+' numeric daily records · '+missingOisst+' missing days preserved as gaps · '+labels[0]+' to '+labels[labels.length-1]+' · NOAA OISST v2.1 · 0.25° grid cell at 13.125° N, 80.375° E, east of Chennai. Daily gridded analysis blending satellite, ship, buoy and Argo inputs; not a local buoy reading, tide-gauge record or tsunami warning.');
          }else{
            chart('topicOceanSstChart','line',[],[]);
            setArchiveChartMessage('topicOceanSstChart','NOAA OISST has no imported numeric rows yet. The weekly source ingestion may be pending or the provider may be unavailable.',false);
          }
        }catch(oisstError){
          chart('topicOceanSstChart','line',[],[]);
          setArchiveChartMessage('topicOceanSstChart','NOAA OISST archive unavailable: '+(oisstError?.message||String(oisstError))+'. Chennai PSMSL tide-gauge history is checked separately.',true);
        }
        const {data,error}=await state.supabase.from('psmsl_observations')
          .select('observation_month,decimal_year,relative_sea_level_mm,missing_days,attention_flag')
          .eq('station_id','205').order('decimal_year',{ascending:true}).limit(1500);
        if(error)throw error;
        const tideRows=Array.isArray(data)?data:[];
        const valid=tideRows.filter(row=>row.relative_sea_level_mm!==null&&row.relative_sea_level_mm!==undefined);
        const gaps=tideRows.length-valid.length;
        if(tideRows.length){
          chart('topicSeaLevelChart','line',tideRows.map(row=>String(row.observation_month)),[{
            label:'Chennai PSMSL station 205 · monthly RLR sea level (mm)',
            data:tideRows.map(row=>row.relative_sea_level_mm===null?null:Number(row.relative_sea_level_mm)),
            borderColor:'#45b9d6',pointRadius:0,tension:0
          }],{scales:{y:{title:{display:true,text:'Relative sea level (mm RLR)'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:10}}}});
          const flagged=tideRows.filter(row=>row.attention_flag&&row.attention_flag!=='000').length;
          setArchiveChartMessage('topicSeaLevelChart',tideRows.length+' monthly source rows · '+valid.length+' numeric months · '+gaps+' missing months retained as chart gaps · '+flagged+' rows carry PSMSL attention flags. Station 205 · Chennai · RLR millimetres relative to the station datum · 1916-01 to 2023-11 · published completeness about 63%. Historical monthly gauge data, not a live tide feed or tsunami warning.');
        }else{
          setArchiveChartMessage('topicSeaLevelChart','The identified Chennai PSMSL station 205 series has not returned any rows.',true);
        }
      }
      if (page === 'Air Quality') {
        setArchiveChartMessage('topicAirStationsChart','Historical OpenAQ station measurements are not imported yet. The live CAMS model estimate is shown separately above and is not a ground-monitor observation.',false);
        setArchiveChartMessage('topicAirCoverageChart','OpenAQ station and sensor metadata are not imported yet. This archive graph will populate after verified station metadata is ingested.',false);
      }
      if (page === 'Earth Observation') {
        // Each evidence graph loads independently so one unavailable dataset cannot hide the others.
        try {
          const thermal=await state.supabase.from('modis_thermal_daily')
            .select('observation_date,satellite,product_id,lst_day,lst_night,lst_unit,qc_day,qc_night,extra_data',{count:'exact'})
            .order('observation_date',{ascending:true}).limit(1000);
          if(thermal.error)throw thermal.error;
          const rows=Array.isArray(thermal.data)?thermal.data.filter(row=>row.observation_date):[];
          if(rows.length){
            const dates=[...new Set(rows.map(row=>String(row.observation_date)))].sort();
            const platforms=[...new Set(rows.map(row=>String(row.satellite||'Unknown')))].sort();
            const series=[];
            const convertToCelsius=(value,unit)=>{
              if(value===null||value===undefined||value===''||!Number.isFinite(Number(value)))return null;
              const numeric=Number(value),normalized=String(unit||'').trim().toLowerCase();
              if(normalized==='k'||normalized==='kelvin')return numeric-273.15;
              if(normalized==='c'||normalized==='°c'||normalized==='degc'||normalized==='celsius')return numeric;
              return null;
            };
            platforms.forEach(platform=>{
              const platformRows=rows.filter(row=>String(row.satellite||'Unknown')===platform);
              const meanFor=(date,field)=>{
                const values=platformRows.filter(row=>String(row.observation_date)===date)
                  .map(row=>convertToCelsius(row[field],row.lst_unit)).filter(Number.isFinite);
                return values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
              };
              const terra=platform.toLowerCase()==='terra';
              series.push({label:platform+' day LST (°C)',data:dates.map(date=>meanFor(date,'lst_day')),borderColor:terra?'#ffb35b':'#e6c66b',pointRadius:2,tension:.08});
              series.push({label:platform+' night LST (°C)',data:dates.map(date=>meanFor(date,'lst_night')),borderColor:terra?'#56b9e9':'#9b8be8',pointRadius:2,tension:.08,borderDash:[5,3]});
            });
            const unsupportedUnits=[...new Set(rows.map(row=>String(row.lst_unit||'').trim()).filter(unit=>unit&&!/^(k|kelvin|c|°c|degc|celsius)$/i.test(unit)))];
            chart('topicModisChart','line',dates,series,{scales:{y:{title:{display:true,text:'Land-surface temperature (°C)'},ticks:{color:'#90a4b8'}}}});
            const missingDayQc=rows.filter(row=>row.qc_day===null||row.qc_day===undefined).length;
            const missingNightQc=rows.filter(row=>row.qc_night===null||row.qc_night===undefined).length;
            const tiles=[...new Set(rows.map(row=>row.extra_data?.source_tile).filter(Boolean))].join(', ')||'not recorded';
            const sourceUnits=[...new Set(rows.map(row=>String(row.lst_unit||'').trim()).filter(Boolean))].join(', ')||'not supplied';
            const spatialStatistic=[...new Set(rows.map(row=>String(row.extra_data?.spatial_statistic||'').trim()).filter(Boolean))].join('; ')||'spatial statistic not supplied';
            setArchiveChartMessage('topicModisChart',(thermal.count??rows.length)+' stored records across '+dates.length+' observation dates · '+dates[0]+' to '+dates[dates.length-1]+' · '+platforms.join(' / ')+' · tile '+tiles+'. Source units: '+sourceUnits+'; Kelvin values converted using °C = K − 273.15. Missing day QC: '+missingDayQc+'/'+rows.length+'; missing night QC: '+missingNightQc+'/'+rows.length+'. Spatial summary: '+spatialStatistic+'. These are tile-level sampled-pixel means, not raster pixels. '+(unsupportedUnits.length?'Unsupported source units excluded from the graph: '+unsupportedUnits.join(', ')+'. ':'')+'Exploratory only; values are not QA-screened and are not suitable for validation.',true);
          }else setArchiveChartMessage('topicModisChart','No MODIS thermal records were returned by Supabase.',false);
        }catch(error){
          setArchiveChartMessage('topicModisChart','MODIS thermal query failed: '+error.message+'. Other Earth Observation graphs will still load.',true);
        }

        try {
          const vegetation=await state.supabase.from('modis_vegetation_summary_stats')
            .select('date,product,band,mean,percent_pixels_pass_qa,pixels_pass_qa,count,tile,location_flag')
            .eq('product','MOD13Q1').order('date',{ascending:true}).limit(2000);
          if(vegetation.error)throw vegetation.error;
          const records=Array.isArray(vegetation.data)?vegetation.data.filter(row=>row.date):[];
          const ndvi=records.filter(row=>row.band==='250m_16_days_NDVI');
          const evi=records.filter(row=>row.band==='250m_16_days_EVI');
          // MODIS vegetation charts blocked until location provenance is reconciled.
          // Any populated location_flag is treated as unresolved provenance, not as a display-only warning.
          const spatialWarnings=[...new Set(records.map(row=>String(row.location_flag||'').trim()).filter(Boolean))];
          const tileLabels=[...new Set(records.map(row=>String(row.tile||'').trim()).filter(Boolean))];
          if(spatialWarnings.length){
            const provenanceMessage='BLOCKED — '+records.length+' imported MOD13Q1 summary rows have unresolved spatial provenance. Tile(s): '+(tileLabels.join(', ')||'not supplied')+'. '+spatialWarnings.join(' | ')+'. NDVI/EVI and product-QA charts are intentionally hidden. Product QA percentages do not validate geographic identity; reconcile the source granule, tile geometry and companion pixel metadata before plotting or using these rows as location-specific evidence.';
            setArchiveChartMessage('topicModisVegetationChart',provenanceMessage,true);
            setArchiveChartMessage('topicModisVegetationQaChart',provenanceMessage,true);
          } else if(ndvi.length||evi.length){
            const dates=[...new Set(records.map(row=>String(row.date)))].sort();
            const meanByDate=rows=>{
              const grouped=new Map();
              rows.forEach(row=>{
                const key=String(row.date),value=row.mean===null||row.mean===undefined?null:Number(row.mean);
                if(!grouped.has(key))grouped.set(key,[]);
                if(Number.isFinite(value))grouped.get(key).push(value);
              });
              return new Map([...grouped].map(([key,values])=>[key,values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null]));
            };
            const qaByDate=rows=>{
              const grouped=new Map();
              rows.forEach(row=>{
                const key=String(row.date),value=row.percent_pixels_pass_qa===null||row.percent_pixels_pass_qa===undefined?null:Number(row.percent_pixels_pass_qa);
                if(!grouped.has(key))grouped.set(key,[]);
                if(Number.isFinite(value))grouped.get(key).push(value);
              });
              return new Map([...grouped].map(([key,values])=>[key,values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null]));
            };
            const ndviMap=meanByDate(ndvi),eviMap=meanByDate(evi);
            const ndviQa=qaByDate(ndvi),eviQa=qaByDate(evi);
            chart('topicModisVegetationChart','line',dates,[
              {label:'NDVI mean · unitless',data:dates.map(date=>ndviMap.get(date)??null),borderColor:'#59c5a2',pointRadius:0,tension:.12},
              {label:'EVI mean · unitless',data:dates.map(date=>eviMap.get(date)??null),borderColor:'#8ca9ef',pointRadius:0,tension:.12}
            ],{scales:{y:{min:-1,max:1,title:{display:true,text:'Vegetation index · unitless'},ticks:{color:'#90a4b8'}}}});
            const qaRows=records.filter(row=>row.percent_pixels_pass_qa!==null&&row.percent_pixels_pass_qa!==undefined&&Number.isFinite(Number(row.percent_pixels_pass_qa)));
            if(qaRows.length){
              chart('topicModisVegetationQaChart','line',dates,[
                {label:'NDVI pixels passing product QA (%)',data:dates.map(date=>ndviQa.get(date)??null),borderColor:'#59c5a2',pointRadius:0,tension:.1},
                {label:'EVI pixels passing product QA (%)',data:dates.map(date=>eviQa.get(date)??null),borderColor:'#8ca9ef',pointRadius:0,tension:.1}
              ],{scales:{y:{min:0,max:100,title:{display:true,text:'Pixels passing product QA (%)'},ticks:{color:'#90a4b8'}}}});
            }else setArchiveChartMessage('topicModisVegetationQaChart','No QA-pass percentage values were supplied with the imported vegetation summaries.',false);
            const tileList=[...new Set(records.map(row=>row.tile).filter(Boolean))].join(', ')||'not supplied';
            const locationFlags=[...new Set(records.map(row=>String(row.location_flag||'').trim()).filter(Boolean))];
            const qaMean=qaRows.length?qaRows.reduce((sum,row)=>sum+Number(row.percent_pixels_pass_qa),0)/qaRows.length:null;
            const qaText=qaRows.length?'QA percentage present on '+qaRows.length+'/'+records.length+' rows; unweighted mean '+qaMean.toFixed(1)+'%':'QA-pass metadata not supplied';
            const locationWarning=locationFlags.length?' Location warning: '+locationFlags.join(' | '):'';
            setArchiveChartMessage('topicModisVegetationChart',records.length+' imported MOD13Q1 summary rows across '+dates.length+' 16-day composite dates · '+dates[0]+' to '+dates[dates.length-1]+' · tile '+tileList+' · '+qaText+'. NDVI and EVI are dimensionless spectral indexes; they are not direct biomass/plant-health measurements.'+locationWarning+' This series is tile-level import evidence only and must not be labelled Chennai until the source tile and companion pixel file agree.');
            if(qaRows.length)setArchiveChartMessage('topicModisVegetationQaChart',qaRows.length+' imported QA percentage values · higher percentage means more pixels passed the product-level QA filter. This is not a geographic validation and does not correct the tile/location conflict.');
          }else {
            setArchiveChartMessage('topicModisVegetationChart','No MODIS vegetation summary rows were returned.',false);
            setArchiveChartMessage('topicModisVegetationQaChart','No MODIS vegetation QA rows were returned.',false);
          }
        }catch(error){
          setArchiveChartMessage('topicModisVegetationChart','MODIS vegetation query failed: '+error.message+'. Thermal and Sentinel status remain available.',true);
        }
        setArchiveChartMessage('topicSentinelChart','No verified Sentinel-1 or Sentinel-2 acquisition records or image assets are stored in the current database. The catalogue entries only register the sources; they are not ingested scenes. No timeline is plotted.',false);
      }
    } catch(error) {
      HISTORICAL_TOPIC_CONFIG[page].charts.forEach(item=>setArchiveChartMessage(item.id,'Could not load the real data for this graph: '+error.message,true));
    }
  }

  async function loadAirQuality(force=false){
    const key=state.location.lat.toFixed(4)+','+state.location.lon.toFixed(4);
    if(state.airQualityLoading)return state.airQuality;
    if(!force&&state.airQualityLocationKey===key&&state.airQualityFetchedAt)return state.airQuality;
    state.airQualityLocationKey=key;state.airQualityError=null;state.airQualityLoading=true;
    const params=new URLSearchParams({
      latitude:String(state.location.lat),longitude:String(state.location.lon),
      current:'us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,aerosol_optical_depth',
      hourly:'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',forecast_days:'3',timezone:'auto',domains:'cams_global'
    });
    try{
      const response=await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?'+params.toString(),{cache:'no-store'});
      if(!response.ok)throw new Error('Air Quality API HTTP '+response.status);
      const payload=await response.json();
      if(!payload?.current||!Array.isArray(payload?.hourly?.time))throw new Error('Incomplete air-quality response');
      state.airQuality=payload;state.airQualityFetchedAt=new Date().toISOString();state.airQualityError=null;
    }catch(error){state.airQuality=null;state.airQualityError=error?.message||'Air-quality estimate unavailable';}
    state.airQualityLoading=false;
    if(state.page==='Air Quality'&&state.location.lat.toFixed(4)+','+state.location.lon.toFixed(4)===key)renderPage();
    return state.airQuality;
  }

  async function loadTopicDailyComparison() {
    const status=$('topicDailyStatus'), body=$('topicDailyRows'), start=$('topicDailyStart')?.value, end=$('topicDailyEnd')?.value;
    if(!status||!body||!start||!end)return;
    if(start>end){status.textContent='Start date must be on or before the end date.';return;}
    const from=new Date(start+'T12:00:00Z'),to=new Date(end+'T12:00:00Z'),span=Math.round((to-from)/86400000)+1;
    if(span>62){status.textContent='Choose a range of 62 days or fewer.';return;}
    const prevFrom=new Date(from),prevTo=new Date(to);prevFrom.setUTCFullYear(prevFrom.getUTCFullYear()-1);prevTo.setUTCFullYear(prevTo.getUTCFullYear()-1);
    const iso=d=>d.toISOString().slice(0,10);
    const url=(a,b)=>'https://archive-api.open-meteo.com/v1/archive?latitude='+encodeURIComponent(state.location.lat)+'&longitude='+encodeURIComponent(state.location.lon)+'&start_date='+iso(a)+'&end_date='+iso(b)+'&daily=temperature_2m_mean,precipitation_sum&timezone=auto';
    status.textContent='Loading daily archive records for '+state.location.name+' and the matching dates one year earlier…';
    body.innerHTML='<tr><td colspan="5">Loading source records…</td></tr>';
    try{
      const responses=await Promise.all([fetch(url(from,to)),fetch(url(prevFrom,prevTo))]);
      const payloads=await Promise.all(responses.map(response=>response.json()));
      if(!responses[0].ok)throw new Error(payloads[0].reason||payloads[0].error||'Current-period archive request failed.');
      if(!responses[1].ok)throw new Error(payloads[1].reason||payloads[1].error||'Previous-year archive request failed.');
      const a=payloads[0].daily,b=payloads[1].daily;
      if(!Array.isArray(a?.time)||!Array.isArray(b?.time))throw new Error('The archive returned no daily series.');
      const previous=new Map(b.time.map((d,i)=>[d.slice(5),{temp:b.temperature_2m_mean?.[i],rain:b.precipitation_sum?.[i]}]));
      const rows=a.time.map((date,i)=>{const p=previous.get(date.slice(5));return {date,temp:a.temperature_2m_mean?.[i],rain:a.precipitation_sum?.[i],prevTemp:p?.temp,prevRain:p?.rain};});
      const fmt=(v,u)=>Number.isFinite(Number(v))?Number(v).toFixed(1)+u:'—';
      body.innerHTML=rows.map(r=>'<tr><td>'+escapeHTML(r.date)+'</td><td>'+fmt(r.temp,' °C')+'</td><td>'+fmt(r.rain,' mm')+'</td><td>'+fmt(r.prevTemp,' °C')+'</td><td>'+fmt(r.prevRain,' mm')+'</td></tr>').join('');
      chart('topicDailyCompareChart','line',rows.map(r=>r.date.slice(5)),[
        {label:'Selected-period mean temperature (°C)',data:rows.map(r=>r.temp),borderColor:'#48c8e5',pointRadius:2,tension:.15},
        {label:'Previous-year mean temperature (°C)',data:rows.map(r=>r.prevTemp),borderColor:'#f2ad68',pointRadius:2,tension:.15}
      ],{scales:{y:{title:{display:true,text:'Daily mean temperature (°C)'},ticks:{color:'#90a4b8'}}}});
      const matched=rows.filter(r=>Number.isFinite(Number(r.prevTemp))).length;
      status.textContent=rows.length+' daily records · '+matched+' previous-year date matches · '+state.location.name+' · Open-Meteo archive · '+(payloads[0].timezone||'provider timezone')+'. Reanalysis estimates, not station readings.';
    }catch(error){status.textContent='Could not load verified daily records: '+error.message+'. No substitute values were generated.';body.innerHTML='<tr><td colspan="5">No verified daily records available.</td></tr>';}
  }

  async function loadHistoricalTopic(page) {
    const config = HISTORICAL_TOPIC_CONFIG[page];
    if (!config) return;
    const grid = $('topicDatasetGrid'), status = $('topicArchiveStatus');
    if (status) status.textContent = 'Checking FORECASTRA catalogue…';
    try {
      let catalogue = historicalCatalogCache;
      if (!Array.isArray(catalogue) || !catalogue.length) {
        const response = await fetch('https://jmwvpdpefpwybmgrywnt.supabase.co/functions/v1/forecastra-historical-data?action=catalog', {headers:{'Accept':'application/json'}});
        const payload = await response.json();
        if (!response.ok || !Array.isArray(payload.datasets)) throw new Error(payload.error || 'Catalogue request failed (HTTP ' + response.status + ')');
        catalogue = payload.datasets;
        historicalCatalogCache = catalogue;
        historicalCatalogCheckedAt = payload.checkedAt || new Date().toISOString();
      }
      const wanted = new Set(config.keys);
      const datasets = catalogue.filter(item => wanted.has(item.dataset_key));
      if (grid) grid.innerHTML = datasets.length ? datasets.map(historicalDatasetCard).join('') : '<article class="content-card"><div class="coverage">No registered datasets were returned for this category.</div></article>';
      const loaded = datasets.filter(item => Number(item.metadata?.record_count || 0) > 0);
      const pending = datasets.filter(item => !Number(item.metadata?.record_count || 0));
      if (status) status.textContent = datasets.length + ' relevant source records · ' + loaded.length + ' with existing imported data · ' + pending.length + ' awaiting retrieval, access or review. Source coverage and limitations are shown in each card.';
      if(state.page===page) refreshPageQualityNotice();
    } catch(error) {
      if (status) status.textContent = 'Could not load this category’s source catalogue: ' + error.message;
      if (grid) grid.innerHTML = '<article class="content-card"><div class="coverage">Source status is unavailable. No data is fabricated.</div></article>';
    }
    await loadHistoricalTopicGraphs(page);
  }

  async function loadThermalArchiveRecords() {
    const summary = $('thermalArchiveSummary');
    const quality = $('thermalArchiveQuality');
    const table = $('thermalArchiveTable');
    if (!summary || !table) return;
    if (!state.supabase) {
      summary.textContent = 'Supabase is not configured in this browser; existing stored MODIS records could not be read.';
      table.innerHTML = '<div class="coverage">No records loaded.</div>';
      return;
    }
    try {
      const {data,error,count} = await state.supabase.from('modis_thermal_daily')
        .select('satellite,product_id,collection,observation_date,lst_day,lst_night,lst_unit,qc_day,qc_night,source_file',{count:'exact'})
        .order('observation_date',{ascending:false}).limit(100);
      if (error) throw error;
      const rows = Array.isArray(data) ? data.slice().sort((a,b)=>String(a.observation_date||'').localeCompare(String(b.observation_date||''))) : [];
      if (!rows.length) {
        summary.textContent = 'No existing MODIS thermal records were returned by Supabase.';
        table.innerHTML = '<div class="coverage">No stored rows are available.</div>';
        return;
      }
      const dates = rows.map(row=>row.observation_date).filter(Boolean).sort();
      const populatedDay = rows.filter(row=>row.qc_day!==null && row.qc_day!==undefined).length;
      const populatedNight = rows.filter(row=>row.qc_night!==null && row.qc_night!==undefined).length;
      const satellites = [...new Set(rows.map(row=>row.satellite).filter(Boolean))].join(', ');
      summary.textContent = (count ?? rows.length).toLocaleString() + ' stored rows · ' + (dates[0] || 'date not supplied') + ' to ' + (dates[dates.length-1] || 'date not supplied') + ' · ' + satellites + ' · Collection ' + [...new Set(rows.map(row=>row.collection).filter(Boolean))].join(', ');
      if (quality) {
        const qcPresent = populatedDay + populatedNight;
        quality.classList.toggle('warning-strip',qcPresent < rows.length * 2);
        quality.textContent = qcPresent === rows.length * 2
          ? 'QC flags are present for every displayed record.'
          : 'Quality-control limitation: day QC is present for ' + populatedDay + '/' + rows.length + ' displayed rows and night QC for ' + populatedNight + '/' + rows.length + '. Missing QC means these imported values cannot yet be presented as QA-screened MODIS observations.';
      }
      const body = rows.slice(0,24).map(row=>'<tr><td>'+escapeHTML(row.observation_date || '—')+'</td><td>'+escapeHTML(row.satellite || '—')+'</td><td>'+escapeHTML(row.product_id || '—')+'</td><td>'+ (row.lst_day===null || row.lst_day===undefined ? '—' : num(row.lst_day,2)+' '+escapeHTML(row.lst_unit || '')) +'</td><td>'+ (row.lst_night===null || row.lst_night===undefined ? '—' : num(row.lst_night,2)+' '+escapeHTML(row.lst_unit || '')) +'</td><td>'+escapeHTML(row.qc_day ?? 'Not supplied')+'</td><td>'+escapeHTML(row.qc_night ?? 'Not supplied')+'</td></tr>').join('');
      const unitSet=[...new Set(rows.map(row=>String(row.lst_unit||'').trim()).filter(Boolean))];
      const commonUnit=unitSet.length===1?unitSet[0]:null;
      table.innerHTML = '<table class="forecast-table"><thead><tr><th>OBSERVATION DATE</th><th>SATELLITE</th><th>PRODUCT</th><th>DAY LST</th><th>NIGHT LST</th><th>DAY QC</th><th>NIGHT QC</th></tr></thead><tbody>'+body+'</tbody></table><p class="metric-foot" style="margin-top:8px">Showing up to 24 most recent stored rows. Stored unit: '+escapeHTML(commonUnit||'missing or mixed across records')+'. No pixel values are inferred from the GIBS map.</p>';
      const chartStatus=$('thermalArchiveChartStatus');
      const chartRows=rows.filter(row=>row.observation_date);
      const toCelsius=(value,unit)=>{
        if(value===null||value===undefined||value===''||!Number.isFinite(Number(value)))return null;
        const numeric=Number(value),normalized=String(unit||'').trim().toLowerCase();
        if(normalized==='k'||normalized==='kelvin')return numeric-273.15;
        if(['c','°c','degc','celsius'].includes(normalized))return numeric;
        return null;
      };
      const hasValues=chartRows.some(row=>row.lst_day!==null&&row.lst_day!==undefined||row.lst_night!==null&&row.lst_night!==undefined);
      const unitsRecognized=chartRows.every(row=>
        (row.lst_day===null||row.lst_day===undefined||toCelsius(row.lst_day,row.lst_unit)!==null) &&
        (row.lst_night===null||row.lst_night===undefined||toCelsius(row.lst_night,row.lst_unit)!==null)
      );
      if(hasValues&&unitsRecognized){
        const dates=[...new Set(chartRows.map(row=>String(row.observation_date)))].sort();
        const platforms=[...new Set(chartRows.map(row=>String(row.satellite||'Unknown')))].sort();
        const series=[];
        platforms.forEach(platform=>{
          const platformRows=chartRows.filter(row=>String(row.satellite||'Unknown')===platform);
          const product=[...new Set(platformRows.map(row=>row.product_id).filter(Boolean))].join('/');
          const valueFor=(date,field)=>{
            const values=platformRows.filter(row=>String(row.observation_date)===date)
              .map(row=>toCelsius(row[field],row.lst_unit)).filter(Number.isFinite);
            return values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
          };
          const isTerra=platform.toLowerCase()==='terra';
          series.push({label:platform+' day LST · '+product+' (°C)',data:dates.map(date=>valueFor(date,'lst_day')),borderColor:isTerra?'#ffb35b':'#e6c66b',pointRadius:2,tension:.1});
          series.push({label:platform+' night LST · '+product+' (°C)',data:dates.map(date=>valueFor(date,'lst_night')),borderColor:isTerra?'#56b9e9':'#9b8be8',pointRadius:2,tension:.1,borderDash:[5,3]});
        });
        chart('thermalArchiveChart','line',dates,series,{scales:{y:{title:{display:true,text:'Land-surface temperature (°C)'}}}});
        if(chartStatus)chartStatus.textContent='Chronological view of '+chartRows.length+' stored MODIS records in °C. Kelvin values converted once using °C = K − 273.15; the table retains original units. These are tile-level means of sampled pixels, not per-pixel raster values. Day QC is missing on '+chartRows.filter(row=>row.qc_day===null||row.qc_day===undefined).length+'/'+chartRows.length+' rows and night QC is missing on '+chartRows.filter(row=>row.qc_night===null||row.qc_night===undefined).length+'/'+chartRows.length+'. Exploratory only; not QA-screened and not suitable for validation.';
      }else if(chartStatus){
        chartStatus.textContent=!hasValues?'Chart withheld because no numeric LST values are stored.':'Chart withheld because one or more stored rows have an unsupported or missing unit. No scale factor or unit is guessed.';
      }
    } catch(error) {
      summary.textContent = 'Could not read existing MODIS thermal records: ' + error.message;
      table.innerHTML = '<div class="coverage">Stored archive query failed. Browse imagery remains separate from the stored-data view.</div>';
    }
  }

  function checkAIConnection() {
    const badge=$('aiConnectionStatus');
    if(!badge)return;
    if(!state.supabase) {
      badge.textContent='SUPABASE NOT CONNECTED';
      badge.classList.add('off');
      badge.classList.remove('warn');
      badge.title='Research AI requires the configured Supabase Edge Function connection.';
      return;
    }
    badge.textContent='READY · PROVIDER TESTS ON SEND';
    badge.classList.remove('off','warn');
    badge.title='Supabase is configured. Groq and OpenRouter are tested when you send a question; this label does not claim either provider is currently healthy.';
  }

  function chatMarkup() {
    return `${pageHeading('Research AI','Ask about weather, rainfall, floods or environmental data')}
    <div class="chat-layout chat-layout-full"><section class="chat-shell chat-shell-full">
      <div class="chat-head chat-head-prominent"><img class="research-brand-icon" src="./icon.png" alt="FORECASTRA logo"><div class="chat-head-copy"><strong>FORECASTRA Research AI</strong><div>Clear answers from available environmental data</div></div><button type="button" class="research-history-toggle" id="researchHistoryToggle" aria-expanded="false" aria-controls="researchHistoryPanel"><span aria-hidden="true">◷</span> History <span class="research-history-count" id="researchHistoryCount">0</span></button><span class="status-pill off" id="aiConnectionStatus">CHECKING…</span></div>
      <div class="ai-usage-strip" id="aiUsagePanel" aria-live="polite">
        <div class="ai-usage-item"><span id="aiUsageAiLabel">Research AI</span><strong id="aiUsageAiRemaining">Loading…</strong></div>
        <div class="ai-usage-item"><span id="aiUsageGraphLabel">Advanced graphs</span><strong id="aiUsageGraphRemaining">Loading…</strong></div>
        <div class="ai-usage-item"><span id="aiUsageSimpleLabel">Simple charts</span><strong id="aiUsageSimpleValue">Unlimited</strong></div>
        <div class="ai-usage-reset" id="aiUsageReset">Resets daily at midnight IST</div>
      </div>
      <aside class="research-history-panel" id="researchHistoryPanel" hidden aria-hidden="true"><div class="research-history-panel-head"><div><strong>Research history</strong><p>Your earlier questions and answers are kept here.</p></div><button type="button" class="research-history-close" id="closeResearchHistory" aria-label="Close history">×</button></div><div class="research-history-items" id="researchHistoryItems"></div></aside>
      <div class="chat-stream" id="chatStream"><div class="chat-welcome"><img class="research-welcome-icon" src="./icon.png" alt="FORECASTRA"><h2>What would you like to investigate?</h2><p>Ask about local weather, rainfall, floods or environmental data. Get clear answers from available evidence.</p><div class="suggestions"><button class="suggestion" data-prompt="Explain the current weather at my selected location in simple words.">Explain current weather</button><button class="suggestion" data-prompt="Show me a graph of the next three days of weather at my selected location.">Show a weather graph</button><button class="suggestion" data-prompt="Compare rainfall forecasts with nearby river observations and historical flood evidence for my selected location. Explain the limits of the comparison.">Compare flood evidence</button><button class="suggestion" data-prompt="Explain the rainfall signals relevant to flood screening at this location.">Explain flood indicators</button><button class="suggestion" data-prompt="Analyse the dataset I uploaded and explain its main trends and limitations.">Analyse uploaded data</button></div></div></div>
      <form class="chat-compose chat-compose-full" id="chatForm"><div class="composer-box"><textarea id="chatInput" rows="1" placeholder="Ask about weather, rain or flood risk…" aria-label="Message FORECASTRA"></textarea><div class="composer-tools"><div class="composer-left"><button type="button" class="tool-btn" id="micButton" title="Dictate your message">🎙 Microphone</button><button type="button" class="tool-btn" id="talkButton" title="Start voice conversation">◉ Talk mode</button><label class="response-depth-control" for="aiResponseDepth"><span>ANSWER DEPTH</span><select id="aiResponseDepth"><option value="concise">Quick</option><option value="standard" selected>Standard</option><option value="deep">Deep analysis</option></select></label><span class="tool-status" id="voiceStatus">Enter to send · Shift + Enter for a new line</span></div><button class="send-btn" id="chatSend" type="submit" aria-label="Send message">↑</button></div></div><div class="composer-disclaimer">AI analysis can be incomplete · Not an official emergency warning</div></form>
    </section></div>`;
  }

  function datasetRegistrySafeUrl(value) {
    try {
      const parsed = new URL(String(value || '').trim());
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch (_) { return ''; }
  }
  function renderDatasetRegistry() {
    const target=$('datasetRegistryRows');
    if(!target)return;
    const all=Array.isArray(state.datasetCatalog)?state.datasetCatalog:[];
    const category=$('datasetTopicFilter')?.value||'all';
    const filter=$('datasetIntegrationFilter')?.value||'all';
    const rows=all.filter(row=>(category==='all'||row.topic_category===category)&&
      (filter==='all'||(filter==='auth'&&row.requires_auth)||(filter==='integrated'&&['live_ingested','available_in_archive','partially_ingested'].includes(row.integration_status))||(filter==='registered'&&['registered_not_ingested','portal_linked_not_connected','catalogued_not_ingested','catalogued_auth_required','provenance_or_ingestion_review'].includes(row.integration_status))));
    const sourceRows=rows.map(row=>{
      const url=datasetRegistrySafeUrl(row.source_url);
      const link=url?'<a class="text-link" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Source ↗</a>':'Source link unavailable';
      const statusText=String(row.integration_status||row.status||'not verified').replaceAll('_',' ');
      const categoryText=escapeHTML(row.topic_category||'Uncategorised');
      const sub=escapeHTML(row.topic_subcategory||row.data_type||'');
      const tags=Array.isArray(row.tags)?row.tags.slice(0,5).map(tag=>'<span class="status-pill off">'+escapeHTML(tag)+'</span>').join(' '):'';
      const scope=escapeHTML(row.spatial_coverage||'Coverage not specified');
      const period=escapeHTML([row.temporal_start,row.temporal_end].filter(Boolean).join(' → ')||'Time coverage not confirmed');
      const role=escapeHTML(String(row.data_role||'reference data').replaceAll('_',' '));
      const quality=escapeHTML(row.quality_notes||'Check product documentation before analysis.');
      return '<tr><td><strong>'+categoryText+'</strong><div class="metric-foot">'+sub+'</div></td>'+
        '<td><strong>'+escapeHTML(row.title||row.dataset_key)+'</strong><div class="metric-foot">'+escapeHTML(row.provider||'Provider not specified')+' · '+role+'</div><div style="margin-top:5px">'+tags+'</div></td>'+
        '<td>'+scope+'<div class="metric-foot">'+period+'</div></td>'+
        '<td><span class="status-pill '+(row.status==='available'?'':'warn')+'">'+escapeHTML(statusText)+'</span><div class="metric-foot">'+(row.requires_auth?'Provider account / key may be required':'No provider key listed')+' · '+escapeHTML(row.license_status||'licence review')+'</div></td>'+
        '<td>'+link+'<div class="metric-foot">'+quality+'</div></td></tr>';
    }).join('');
    target.innerHTML=rows.length
      ?'<div class="table-wrap"><table class="data-table"><thead><tr><th>TOPIC</th><th>DATASET / PROVIDER</th><th>SPATIAL + TIME COVERAGE</th><th>INGESTION / ACCESS</th><th>SOURCE / QUALITY NOTES</th></tr></thead><tbody>'+sourceRows+'</tbody></table></div>'
      :'<div class="info-strip">No catalogue records match the selected filters.</div>';
    const count=$('datasetRegistryCount');
    if(count)count.textContent=rows.length+' / '+all.length+' sources shown';
    const available=all.filter(row=>row.status==='available').length;
    const auth=all.filter(row=>row.requires_auth).length;
    const integrated=all.filter(row=>['live_ingested','available_in_archive','partially_ingested'].includes(row.integration_status)).length;
    const registered=all.filter(row=>['registered_not_ingested','portal_linked_not_connected','catalogued_not_ingested','catalogued_auth_required','provenance_or_ingestion_review'].includes(row.integration_status)).length;
    const summary=$('datasetRegistrySummary');
    if(summary)summary.innerHTML=
      metric('REGISTERED SOURCES',String(all.length),'','Categorised provider records')+
      metric('DATA AVAILABLE',String(available),'','Catalogue status marked available')+
      metric('ACTIVE / ARCHIVED',String(integrated),'','Connected or stored in FORECASTRA')+
      metric('NEEDS ACCESS / IMPORT',String(registered+auth),'','Credentials, processing or ingestion pending');
    const population=$('datasetPopulationSummary');
    if(population)population.innerHTML=
      metric('WORLDPOP RING RECORDS',Number(state.datasetExposureCount||0).toLocaleString(languageLocale()),'rows','20 Tamil Nadu reference centres · 2015–2030')+
      metric('REFERENCE CENTRES','20','','Approximate city-centre coordinates')+
      metric('RADIAL BANDS','4','','0–1, 1–3, 3–5 and 5–10 km')+
      metric('TIME SERIES','16','years','2015–2026 estimates · 2027–2030 projections');
    const soilSummary=$('soilGridsSummary');
    if(soilSummary)soilSummary.innerHTML=
      metric('SOIL PROPERTY RECORDS',Number(state.soilGridsSampleCount||0).toLocaleString(languageLocale()),'rows','SoilGrids 250 m reference samples')+
      metric('REFERENCE LOCATIONS','5','','Chennai, Coimbatore, Madurai, Tiruchirappalli, Cuddalore')+
      metric('PROPERTY LAYERS','13','','Texture, bulk density, pH, carbon and water-retention proxies')+
      metric('DEPTH INTERVALS','6','','0–5 cm to 100–200 cm');
    const status=$('datasetRegistryStatus');
    if(status)status.textContent=state.datasetCatalogError?'Catalogue refresh failed: '+state.datasetCatalogError:'Registry loaded · '+all.length+' registered sources · '+Number(state.datasetExposureCount||0).toLocaleString(languageLocale())+' population records';
  }
  async function loadDatasetRegistry() {
    const target=$('datasetRegistryRows');
    if(!target)return;
    if(!state.supabase?.from){
      target.innerHTML='<div class="info-strip warning-strip">Supabase is not connected. The dataset registry cannot be loaded.</div>';
      return;
    }
    target.innerHTML='<div class="info-strip">Loading categorised source records and ingestion totals…</div>';
    state.datasetCatalogError=null;
    try{
      const [catalog,population,soilgrids]=await Promise.all([
        state.supabase.from('historical_dataset_catalog')
          .select('dataset_key,provider,title,description,data_type,spatial_coverage,temporal_start,temporal_end,temporal_resolution,requires_auth,status,source_url,license_name,topic_category,topic_subcategory,hazard_domain,data_role,integration_status,priority_rank,license_status,quality_notes,tags,metadata')
          .order('priority_rank',{ascending:true}).order('topic_category',{ascending:true}).limit(300),
        state.supabase.from('population_exposure_context').select('id',{count:'exact',head:true}),
        state.supabase.from('soilgrids_reference_samples').select('id',{count:'exact',head:true})
      ]);
      if(catalog.error)throw catalog.error;
      if(population.error)throw population.error;
      if(soilgrids.error)throw soilgrids.error;
      state.datasetCatalog=catalog.data||[];
      state.datasetExposureCount=population.count||0;
      state.soilGridsSampleCount=soilgrids.count||0;
      renderDatasetRegistry();
    }catch(error){
      state.datasetCatalogError=error?.message||'Dataset registry could not be loaded.';
      if(target)target.innerHTML='<div class="info-strip warning-strip">Could not load the source registry: '+escapeHTML(state.datasetCatalogError)+'</div>';
      const status=$('datasetRegistryStatus');if(status)status.textContent='Registry unavailable · '+state.datasetCatalogError;
    }
  }

  async function importSoilGridsSamples() {
    const button=$('importSoilGridsSamples');
    const status=$('soilGridsImportStatus');
    if(!state.supabase?.functions?.invoke){statusToast('Supabase is not connected.',true);return;}
    if(button){button.disabled=true;button.textContent='Querying SoilGrids (rate-limited)…';}
    if(status)status.textContent='Requesting SoilGrids v2 properties for five reference points. The API limit is five requests per minute; requests are spaced accordingly. Missing layers are left blank.';
    try{
      const result=await state.supabase.functions.invoke('forecastra-open-climate-ingest',{body:{action:'ingest_soilgrids_tn_samples'}});
      if(result.error){
        let detail='';
        try{const response=result.error.context;if(response?.clone){const payload=await response.clone().json();detail=payload?.error||payload?.message||'';}}catch(_){}
        throw new Error(detail||result.error.message||'SoilGrids import request failed.');
      }
      const payload=result.data||{};
      const item=Array.isArray(payload.results)?payload.results[0]||{}:payload;
      if(item.status==='error'||payload.error)throw new Error(item.message||payload.error||'SoilGrids import failed.');
      const count=Number(item.inserted_or_updated||item.rows_upserted||0);
      const points=Number(item.reference_points_completed||0);
      const failed=Array.isArray(item.failed_points)?item.failed_points.length:0;
      const message='SoilGrids import finished: '+count.toLocaleString(languageLocale())+' values upserted · '+points+' locations completed · '+failed+' failed.';
      if(status)status.textContent=message+' 250 m modelled samples are not field measurements.';
      statusToast(message,failed>0||item.status==='partial');
      await loadDatasetRegistry();
    }catch(error){
      const message=error?.message||'SoilGrids import failed.';
      if(status)status.textContent='Import failed: '+message;
      statusToast(message,true);
    }finally{
      if(button){button.disabled=false;button.textContent='↻ Import / refresh SoilGrids samples';}
    }
  }

  async function importWorldPopExposure() {
    const button=$('importWorldPopExposure');
    const status=$('worldPopImportStatus');
    if(!state.supabase?.functions?.invoke){
      statusToast('Supabase is not connected.',true);return;
    }
    if(button){button.disabled=true;button.textContent='Importing annual population data…';}
    if(status)status.textContent='Requesting WorldPop Global2 R2025A: 20 reference centres × 16 years × four radial bands. Missing source years will be reported, not filled with invented values.';
    try{
      const result=await state.supabase.functions.invoke('forecastra-open-climate-ingest',{body:{action:'ingest_worldpop_exposure'}});
      if(result.error){
        let detail='';
        try{const response=result.error.context;if(response?.clone){const payload=await response.clone().json();detail=payload?.error||payload?.message||'';}}catch(_){}
        throw new Error(detail||result.error.message||'WorldPop import request failed.');
      }
      const payload=result.data||{};
      const item=Array.isArray(payload.results)?payload.results[0]||{}:payload;
      if(item.status==='error'||payload.error)throw new Error(item.message||payload.error||'WorldPop import failed.');
      const count=Number(item.inserted_or_updated||item.rows_upserted||0);
      const years=Array.isArray(item.years_succeeded)?item.years_succeeded.length:16;
      const failed=Array.isArray(item.years_failed)?item.years_failed.length:0;
      const message='WorldPop import completed: '+count.toLocaleString(languageLocale())+' records upserted · '+years+' years completed · '+failed+' years failed.';
      if(status)status.textContent=message+(failed?' Some source years need a retry.':' All requested years were returned.');
      statusToast(message,failed>0||item.status==='partial');
      await loadDatasetRegistry();
    }catch(error){
      const message=error?.message||'WorldPop import failed.';
      if(status)status.textContent='Import failed: '+message;
      statusToast(message,true);
    }finally{
      if(button){button.disabled=false;button.textContent='↻ Import / refresh WorldPop exposure';}
    }
  }

  function dataLabPage() {
    return `${pageHeading('Data Laboratory','Upload datasets, explore environmental data and compare flood-model performance')}
      <div class="upload-zone"><strong>Drop a dataset here or choose a file</strong><p>Upload weather bulletins and reports (PDF, TXT) or datasets (CSV, XLSX, XLS, JSON). Files are analysed in this browser session.</p><input id="dataFile" type="file" aria-label="Choose a dataset or report file" accept=".pdf,.txt,.csv,.xlsx,.xls,.json,application/pdf,text/plain,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"><button class="primary-btn" id="chooseDatasetFile" type="button" style="margin-top:10px">Choose a file</button><p class="metric-foot">Supported: CSV, XLSX, XLS, JSON, PDF and TXT · Maximum 25 MB</p></div>
      <div id="datasetOutput" style="margin-top:14px">${panel('DATASET WORKSPACE','',`<div class="coverage">No dataset loaded. Upload a table to calculate count, mean, minimum, maximum, standard deviation and simple outlier flags for numeric columns. Avoid uploading private or sensitive personal information.</div>`)}</div>

      <section class="content-card" style="margin-top:16px" aria-labelledby="datasetRegistryTitle">
        <div class="section-heading"><div><div class="eyebrow">RESEARCH DATA INVENTORY · SOURCE PROVENANCE</div><h2 id="datasetRegistryTitle">Environmental Dataset Registry</h2><p class="muted">Browse every registered source by scientific topic, access requirements, integration state, coverage and quality notes.</p></div><span class="status-pill" id="datasetRegistryCount">Loading sources…</span></div>
        <div class="report-actions" style="margin:10px 0">
          <label for="datasetTopicFilter">Topic</label>
          <select id="datasetTopicFilter" aria-label="Filter datasets by topic">
            <option value="all">All research topics</option>
            <option>Weather & Climate</option><option>Climate Change & Extremes</option><option>Floods & Hydrology</option><option>Population & Exposure</option><option>Landslides & Geohazards</option><option>Cyclones & Severe Weather</option><option>Oceans & Coastal Hazards</option><option>Air Quality</option><option>Wildfire & Thermal</option><option>Heat & Climate Extremes</option><option>Earth Observation</option><option>Drought & Soil Moisture</option><option>Official Warnings</option><option>Earthquakes & Volcanoes</option><option>Geospatial & Reference Data</option>
          </select>
          <label for="datasetIntegrationFilter">Integration</label>
          <select id="datasetIntegrationFilter" aria-label="Filter datasets by integration state">
            <option value="all">All integration states</option><option value="integrated">Connected / archived</option><option value="registered">Registered / pending</option><option value="auth">Requires access / key</option>
          </select>
          <button class="secondary-btn" id="refreshDatasetRegistry" type="button">↻ Refresh registry</button>
        </div>
        <div id="datasetRegistrySummary" class="metric-grid"><div class="info-strip">Loading registry summary…</div></div>
        <div class="content-card" style="margin-top:12px">
          <h3>TAMIL NADU · POPULATION EXPOSURE CONTEXT</h3>
          <p>WorldPop Global2 R2025A · 100 m population surface · approximate city-centre reference points · 1, 3, 5 and 10 km radial catchments</p>
          <div id="datasetPopulationSummary" class="metric-grid"><div class="info-strip">Checking the population archive…</div></div>
          <div class="report-actions" style="margin-top:12px"><button class="primary-btn" id="importWorldPopExposure" type="button">↻ Import / refresh WorldPop exposure</button></div>
          <div class="metric-foot" id="worldPopImportStatus" role="status" aria-live="polite">Stored estimates and projections remain separate. These are radial exposure summaries, not district population totals.</div>
        </div>
        <div class="content-card" style="margin-top:12px">
          <h3>TAMIL NADU · SOIL PROPERTY REFERENCE SAMPLES</h3>
          <p>ISRIC SoilGrids v2 · 250 m modelled properties · 13 property layers · six depth intervals · median, mean and uncertainty summaries at five named reference points.</p>
          <div id="soilGridsSummary" class="metric-grid"><div class="info-strip">Checking SoilGrids archive…</div></div>
          <div class="report-actions" style="margin-top:12px"><button class="primary-btn" id="importSoilGridsSamples" type="button">↻ Import / refresh SoilGrids samples</button></div>
          <div class="metric-foot" id="soilGridsImportStatus" role="status" aria-live="polite">SoilGrids is a modelled 250 m soil-property product. Sampled coordinates are reference points, not a complete district soil map or laboratory analysis.</div>
        </div>
        <div id="datasetRegistryStatus" class="info-strip" role="status" aria-live="polite">Waiting for source registry…</div>
        <div id="datasetRegistryRows" style="margin-top:12px"><div class="info-strip">Loading categorised dataset catalogue…</div></div>
      </section>
      <section class="content-card" style="margin-top:16px" aria-labelledby="scienceReadinessTitle">
        <div class="section-heading"><div><div class="eyebrow">INDEPENDENT EVIDENCE PIPELINE</div><h2 id="scienceReadinessTitle">Station & Flood-Event Readiness</h2><p class="muted">NOAA GHCNh station archive · co-located forecast vintages · event inventory</p></div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="status-pill off" id="scienceReadinessStatus">CHECKING…</span><button class="secondary-btn" id="refreshScienceReadiness" type="button">↻ Refresh evidence status</button></div></div>
        <div id="scienceReadinessMetrics"><div class="info-strip">Loading scientific evidence counts…</div></div>
        <div class="info-strip warning-strip" id="scienceReadinessNotice" role="note">Counts will be loaded from the server. Archived weather observations are not automatically treated as ground truth, and station checks are not flood-event validation.</div>
      </section>
      <section class="content-card" style="margin-top:16px" aria-labelledby="noaaRawArchiveTitle">
        <div class="section-heading"><div><div class="eyebrow">NOAA GHCNh · CHENNAI AIRPORT</div><h2 id="noaaRawArchiveTitle">Chennai Airport: daily weather patterns</h2><p class="muted">Individual archived reports are grouped by date. Each bar shows the average of the available reports that day, making day-to-day patterns easier to compare. Source quality flags are not supplied for every report, so this is preliminary context—not verified live weather.</p></div><span class="status-pill warn" id="noaaRawQualityBadge">PRELIMINARY · QC NOT PROVIDED</span></div>
        <div id="noaaRawStationStatus" class="info-strip warning-strip" role="status" aria-live="polite">Waiting for NOAA raw-report archive data…</div>
        <div class="noaa-archive-chart-grid">
          <article class="content-card noaa-archive-chart-card"><h3>Daily average air temperature</h3><div class="chart-box"><canvas id="noaaTemperatureChart"></canvas></div><p class="metric-foot">Average of available archived reports · °C · grouped by UTC date</p></article>
          <article class="content-card noaa-archive-chart-card"><h3>Daily average wind speed</h3><div class="chart-box"><canvas id="noaaWindChart"></canvas></div><p class="metric-foot">Average of available archived reports · m/s · grouped by UTC date</p></article>
          <article class="content-card noaa-archive-chart-card"><h3>Daily average relative humidity</h3><div class="chart-box"><canvas id="noaaHumidityChart"></canvas></div><p class="metric-foot">Average of available archived reports · % · grouped by UTC date</p></article>
        </div>
        <p class="metric-foot" style="margin-top:10px">These daily bars summarize delayed NOAA archive reports, not live observations or government warnings. Missing quality flags remain missing; daily averages are easier to compare but are still preliminary and are not treated as verified ground truth.</p>
      </section>
      <section class="content-card" style="margin-top:16px" aria-labelledby="modelComparisonTitle">
        <div class="section-heading"><div><div class="eyebrow">MODEL EVALUATION</div><h2 id="modelComparisonTitle">Fair Flood-Model Comparison</h2><p class="muted">Baseline Model A vs Enhanced Model B · Chennai and Tamil Nadu</p></div><span class="status-pill warn" id="modelComparisonStatus">NOT EVALUATED</span></div>
        <p>Purpose: check whether Model B predicts floods more accurately and earlier than Model A, without creating more false warnings.</p>
        <div class="two-col" style="margin-top:12px">
          <div class="context-card"><h3>1 · USE REAL REFERENCE DATA</h3><p>Use validated river-gauge readings and independent satellite flood maps. Keep official alerts as a separate warning reference; a rain alert alone does not prove that flooding occurred.</p></div>
          <div class="context-card"><h3>2 · TEST BOTH MODELS FAIRLY</h3><p>Use the same locations, forecast times, input weather data and unseen test events. Keep future observations out of earlier forecasts.</p></div>
          <div class="context-card"><h3>3 · CHECK THE MAIN SCORES</h3><p><strong>MAE / RMSE:</strong> prediction error. <strong>POD:</strong> floods detected. <strong>FAR:</strong> false warnings. <strong>Lead time:</strong> how early a useful warning arrives.</p></div>
          <div class="context-card"><h3>4 · CHECK THE RESULT IS RELIABLE</h3><p>Compare A and B on each same event, calculate 95% confidence intervals and check whether the improvement is consistent across districts and seasons.</p></div>
        </div>
        <div style="margin-top:14px"><h3>COMPARISON SCORECARD</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>Measure</th><th>What it tells us</th><th>Better result</th></tr></thead><tbody>
          <tr><td>MAE / RMSE</td><td>How far water-level predictions are from observations</td><td>Lower</td></tr>
          <tr><td>POD</td><td>Share of observed flood events detected</td><td>Higher</td></tr>
          <tr><td>FAR</td><td>Share of issued warnings that were false</td><td>Lower</td></tr>
          <tr><td>Warning lead time</td><td>How much advance notice is provided</td><td>Earlier, while still accurate</td></tr>
          <tr><td>Runtime</td><td>Time needed to produce a forecast</td><td>Lower, if accuracy is maintained</td></tr>
        </tbody></table></div></div>
        <div class="info-strip warning-strip" style="margin-top:12px"><strong>No performance result is claimed.</strong> The evaluation tables are storage structures only. Do not compare Model A and Model B until both have prediction rows for the same spatially resolved, independently verified events and the same held-out test window.</div>
        <p class="metric-foot" style="margin-top:10px">Records are structured in Supabase tables: model_comparison_runs and model_comparison_event_scores. These tables have Row Level Security enabled and are not exposed to public browser roles.</p>
      </section>`;
  }
  function reportsPage() {
    return `${pageHeading('Reports','Generate a shareable snapshot from the currently loaded environmental context')}
      <div class="two-col"><div class="content-card"><h3>REPORT CONTENT</h3><p>Current selected location, available weather observations and forecast values, screening indicators, data-source status and optional uploaded-dataset summary.</p><div class="report-actions" style="margin-top:16px"><button class="primary-btn" id="exportJson">Export JSON report</button><button class="secondary-btn" id="exportCsv">Export forecast CSV</button><button class="secondary-btn" id="printReport">Print / Save as PDF</button></div></div><div class="content-card"><h3>REPORT LIMITATIONS</h3><p>Hazard indicators are not official alerts or validated probabilities. Forecast-grid values are not station observations. AI summaries may contain errors and should be checked against source data.</p></div></div>`;
  }


  const STUDENT_PROJECTS_STORAGE_KEY='forecastraStudentResearchProjectsV1';
  const COLLEGE_WORKSPACE_STORAGE_KEY='forecastraCollegeWorkspaceV1';
  const COLLEGE_REVIEW_STATES=['Planning','Submitted','Reviewing','Approved','Revision requested','Completed'];
  function workspaceRead(key,fallback) {
    try { const raw=localStorage.getItem(key);if(!raw)return fallback;return JSON.parse(raw)??fallback; }
    catch(error){console.warn('Workspace data could not be read:',error?.message||error);return fallback;}
  }
  function workspaceWrite(key,value) {
    try { const serialized=JSON.stringify(value);if(serialized.length>1800000)throw new Error('Workspace is too large for browser storage. Export a backup and remove older projects.');localStorage.setItem(key,serialized);return true; }
    catch(error){statusToast(error?.message||'Could not save this workspace in browser storage.',true);return false;}
  }
  function workspaceId() {
    if(window.crypto?.randomUUID)return window.crypto.randomUUID().replace(/-/g,'');
    const bytes=new Uint8Array(16);if(window.crypto?.getRandomValues)window.crypto.getRandomValues(bytes);else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
    return Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  }
  function getStudentResearchProjects() {
    const value=workspaceRead(STUDENT_PROJECTS_STORAGE_KEY,[]);
    return Array.isArray(value)?value.filter(item=>item&&typeof item==='object'&&typeof item.id==='string'):[];
  }
  function workspaceNullableNumber(value) { if(value===null||value===undefined||value==='')return null;const number=Number(value);return Number.isFinite(number)?number:null; }
  function researchEvidenceSnapshot() {
    const current=state.weather?.current||{},daily=state.weather?.daily||{},dataset=state.dataset||null;
    return {
      capturedAt:new Date().toISOString(),activePage:state.page,
      location:{name:String(state.location?.name||'Not selected'),latitude:workspaceNullableNumber(state.location?.lat),longitude:workspaceNullableNumber(state.location?.lon)},
      weather:state.weather?{source:'Open-Meteo forecast API',retrievedAt:state.weatherFetchedAt||null,validAt:current.time||null,timezone:state.weather.timezone||null,temperatureC:workspaceNullableNumber(current.temperature_2m),humidityPercent:workspaceNullableNumber(current.relative_humidity_2m),precipitationMm:workspaceNullableNumber(current.precipitation),windSpeedKmh:workspaceNullableNumber(current.wind_speed_10m),nextForecastDay:daily.time?.[0]||null,nextForecastRainMm:workspaceNullableNumber(daily.precipitation_sum?.[0])}:null,
      uploadedDataset:dataset?{name:String(dataset.name||'Uploaded dataset'),rows:Array.isArray(dataset.rows)?dataset.rows.length:null,columns:Array.isArray(dataset.columns)?dataset.columns.length:null,numericFields:(dataset.numeric||[]).slice(0,30)}:null,
      evidenceNote:'This snapshot records only data available in the browser at capture time. Missing values remain unknown; forecast-grid values are not station observations.'
    };
  }
  function researchProjectDate(value) {
    const date=new Date(value||'');return Number.isFinite(date.getTime())?new Intl.DateTimeFormat(languageLocale(),{dateStyle:'medium',timeStyle:'short'}).format(date):'Date not recorded';
  }
  function researchProjectCard(project) {
    const evidence=project.evidence||{},weather=evidence.weather||null,location=evidence.location||{};
    const temp=Number.isFinite(weather?.temperatureC)?weather.temperatureC.toFixed(1)+'°C':'Not captured';
    const rain=Number.isFinite(weather?.nextForecastRainMm)?weather.nextForecastRainMm.toFixed(1)+' mm':'Not captured';
    return '<article class="workspace-project-card"><div class="workspace-project-top"><div><span class="workspace-eyebrow">'+escapeHTML(project.topic||'Environmental research')+'</span><h3>'+escapeHTML(project.title||'Untitled project')+'</h3></div><span class="workspace-status">'+escapeHTML(project.status||'Draft')+'</span></div>'+
      '<p class="workspace-project-question">'+escapeHTML(project.question||'No research question added yet.')+'</p>'+
      '<div class="workspace-project-meta"><span>LOCATION · '+escapeHTML(location.name||'Not captured')+'</span><span>UPDATED · '+escapeHTML(researchProjectDate(project.updatedAt||project.createdAt))+'</span><span>TEMP · '+temp+'</span><span>FORECAST RAIN · '+rain+'</span></div>'+
      '<div class="workspace-project-actions"><label class="workspace-compare-choice"><input type="checkbox" data-student-compare="'+escapeHTML(project.id)+'"> Compare</label><button class="secondary-btn" type="button" data-student-edit="'+escapeHTML(project.id)+'">Edit</button><button class="secondary-btn" type="button" data-student-export="'+escapeHTML(project.id)+'">Export JSON</button><button class="secondary-btn" type="button" data-student-report="'+escapeHTML(project.id)+'">Report</button><button class="secondary-btn danger-btn" type="button" data-student-delete="'+escapeHTML(project.id)+'">Delete</button></div></article>';
  }
  function renderStudentResearchProjectList() {
    const output=$('studentProjectsList');if(!output)return;
    const projects=getStudentResearchProjects().sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')));
    if($('studentProjectsCount'))$('studentProjectsCount').textContent=String(projects.length)+' saved';
    output.innerHTML=projects.length?projects.map(researchProjectCard).join(''):'<div class="workspace-empty"><strong>No saved research projects yet</strong><p>Create a project above. Capture the selected location, available weather context and uploaded dataset summary.</p></div>';
  }
  function studentPlanToolsMarkup() {
    const tools=[
      {title:'Multi-Hazard Analysis',page:'Multi-Hazard Interaction',summary:'Bring weather, terrain, river and infrastructure evidence together, and review what is available or still missing.'},
      {title:'Forecast Validation',page:'Forecast Validation Centre',summary:'Review matched forecast-versus-observation metrics. Flood-model scores require independent, location-matched event evidence.'},
      {title:'Infrastructure',page:'Infrastructure Intelligence',summary:'Explore mapped roads, bridges, waterways and imported drainage context around the selected location.'},
      {title:'Digital Twin',page:'Environmental Digital Twin',summary:'View nearby roads, bridges, waterways and water bodies in a 2D spatial prototype.'},
      {title:'What-If Scenarios',page:'What-If Scenario Lab',summary:'Adjust rainfall and catchment assumptions to test an illustrative runoff estimate.'},
      {title:'Interactive Timeline',page:'Interactive Timeline',summary:'Explore the stored Chennai reference-point daily weather record as monthly time series.'},
      {title:'Scientific Reports',page:'Scientific Reports',summary:'Create dated evidence reports with source, method, missing-data and validation notes.'}
    ];
    return '<section class="content-card student-plan-tools-wrap"><div class="section-heading"><div><div class="eyebrow">STUDENT PLAN INCLUDES</div><h2>Advanced research tools</h2><p class="muted">Open the specialist analysis modules included in Student Plus.</p></div><span class="status-pill">7 tools</span></div><div class="student-plan-tools">'+
      tools.map((tool,index)=>'<article class="student-tool-card"><div class="eyebrow">TOOL '+String(index+1).padStart(2,'0')+'</div><h3>'+escapeHTML(tool.title)+'</h3><p>'+escapeHTML(tool.summary)+'</p><button class="secondary-btn" type="button" data-go="'+escapeHTML(tool.page)+'">Open tool</button></article>').join('')+
      '</div></section>';
  }
  function researchProjectsPage() {
    if(!state.studentPlusAccess)return workspaceAccessGatePage('student');
    const projects=getStudentResearchProjects(),editing=!!state.editingStudentResearchProject;
    return pageHeading('Student Research Workspace','Build investigations, save evidence snapshots and create source-aware reports','<button class="secondary-btn" type="button" data-go="Plans & Access">Plans & Access</button>')+
      ownerPreviewSessionBar('Student Plus')+
      '<div class="workspace-notice"><strong>STUDENT PLUS · BETA WORKSPACE</strong><p>This beta is free only for the approved owner Google account. Projects are saved only in this browser on this device. Export JSON to back up or transfer a project. Do not store private personal information.</p></div>'+
      studentPlanToolsMarkup()+
      '<div class="workspace-layout"><section class="content-card workspace-form-card"><div class="eyebrow">RESEARCH BUILDER</div><h2 id="studentProjectFormTitle">Create a research project</h2><p class="muted">Record the question, topic and findings. Attach the data context currently loaded in FORECASTRA.</p>'+
      '<form id="studentProjectForm" class="workspace-form"><label>Project title<input id="studentProjectTitle" maxlength="120" required placeholder="e.g. Rainfall and urban waterlogging study"></label>'+
      '<label>Research topic<select id="studentProjectTopic"><option>Weather & Climate</option><option>Rainfall & Floods</option><option>Drainage & Infrastructure</option><option>Cyclones & Coastal Hazards</option><option>Soil & Landslides</option><option>Climate Trends</option><option>Environmental Data Science</option><option>Other</option></select></label>'+
      '<label>Research question<textarea id="studentProjectQuestion" maxlength="700" rows="3" required placeholder="What relationship or question are you investigating?"></textarea></label>'+
      '<label>Notes, methods and findings<textarea id="studentProjectNotes" maxlength="6000" rows="5" placeholder="Record your method, observations, limitations and next steps."></textarea></label>'+
      '<div class="workspace-evidence-preview"><strong>Evidence snapshot to attach</strong><span>Location: '+escapeHTML(state.location?.name||'Not selected')+'</span><span>Weather: '+(state.weather?'Available in this session':'Not loaded in this session')+'</span><span>Uploaded dataset: '+escapeHTML(state.dataset?.name||'None loaded')+'</span></div>'+
      '<div class="report-actions"><button class="primary-btn" type="submit" id="studentProjectSave">Save project</button><button class="secondary-btn" type="button" id="studentProjectCancel" '+(editing?'':'hidden')+'>Cancel edit</button></div></form></section>'+
      '<section class="content-card"><div class="section-heading"><div><div class="eyebrow">YOUR RESEARCH LIBRARY</div><h2>Saved projects</h2><p class="muted">Compare snapshots from different project runs and export project files.</p></div><span class="status-pill" id="studentProjectsCount">'+projects.length+' saved</span></div>'+
      '<div class="workspace-toolbar"><button class="secondary-btn" type="button" id="compareResearchProjects">Compare selected (2)</button><button class="secondary-btn" type="button" id="exportAllStudentProjects">Export all</button><button class="secondary-btn" type="button" id="chooseStudentProjectImport">Import backup</button><input id="studentProjectImport" type="file" accept=".json,application/json" hidden></div>'+
      '<div id="studentProjectsList" class="workspace-project-list"></div><div id="studentProjectCompareOutput" class="workspace-compare-output" aria-live="polite"></div></section></div>';
  }
  function resetStudentResearchForm() {
    state.editingStudentResearchProject=null;$('studentProjectForm')?.reset();
    if($('studentProjectFormTitle'))$('studentProjectFormTitle').textContent='Create a research project';
    if($('studentProjectSave'))$('studentProjectSave').textContent='Save project';
    if($('studentProjectCancel'))$('studentProjectCancel').hidden=true;
  }
  function saveStudentResearchProject(event) {
    event.preventDefault();
    const title=$('studentProjectTitle')?.value?.trim()||'',question=$('studentProjectQuestion')?.value?.trim()||'';
    if(!title||!question){statusToast('Add a project title and research question first.',true);return;}
    const projects=getStudentResearchProjects(),existing=projects.find(item=>item.id===state.editingStudentResearchProject);
    const project={id:existing?.id||workspaceId(),title:title.slice(0,120),topic:$('studentProjectTopic')?.value||'Other',question:question.slice(0,700),notes:($('studentProjectNotes')?.value||'').trim().slice(0,6000),status:existing?.status||'Draft',createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),evidence:existing?.evidence||researchEvidenceSnapshot()};
    const next=existing?projects.map(item=>item.id===existing.id?project:item):[project,...projects];
    if(next.length>60){statusToast('This browser supports up to 60 saved projects. Export a backup and remove older projects.',true);return;}
    if(!workspaceWrite(STUDENT_PROJECTS_STORAGE_KEY,next))return;
    resetStudentResearchForm();renderStudentResearchProjectList();statusToast(existing?'Research project updated.':'Research project saved on this device.');
  }
  function editStudentResearchProject(id) {
    const project=getStudentResearchProjects().find(item=>item.id===id);if(!project)return;
    state.editingStudentResearchProject=id;$('studentProjectTitle').value=project.title||'';$('studentProjectTopic').value=project.topic||'Other';
    $('studentProjectQuestion').value=project.question||'';$('studentProjectNotes').value=project.notes||'';
    $('studentProjectFormTitle').textContent='Edit research project';$('studentProjectSave').textContent='Save changes';$('studentProjectCancel').hidden=false;
    $('studentProjectForm')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function exportResearchProject(project) {
    if(!project)return;
    const pack={app:'FORECASTRA · Quantum Minds',type:'forecastra-research-project',schemaVersion:1,exportedAt:new Date().toISOString(),project};
    const filename='forecastra-project-'+String(project.title||'research').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)+'.json';
    createDownload(filename,JSON.stringify(pack,null,2),'application/json');
  }
  function exportAllStudentResearchProjects() {
    const projects=getStudentResearchProjects();if(!projects.length){statusToast('There are no saved projects to export.',true);return;}
    createDownload('forecastra-student-research-backup.json',JSON.stringify({app:'FORECASTRA · Quantum Minds',type:'forecastra-research-projects',schemaVersion:1,exportedAt:new Date().toISOString(),projects},null,2),'application/json');
  }
  function printableResearchProject(project) {
    const evidence=project.evidence||{},location=evidence.location||{},weather=evidence.weather||{},dataset=evidence.uploadedDataset||{};
    const row=(label,value)=>'<tr><th>'+escapeHTML(label)+'</th><td>'+escapeHTML(value??'Not captured')+'</td></tr>';
    const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+escapeHTML(project.title||'FORECASTRA research report')+'</title><style>body{font:15px/1.6 Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 22px;color:#172536}h1,h2{color:#0d536a}table{border-collapse:collapse;width:100%;margin:15px 0}th,td{padding:9px;border:1px solid #d5e0e8;text-align:left;vertical-align:top}th{width:28%;background:#eff5f8}.note{white-space:pre-wrap}footer{margin-top:35px;border-top:1px solid #ccd7df;padding-top:12px;color:#526678;font-size:12px}@media print{body{margin:0;max-width:none}}</style><h1>'+escapeHTML(project.title||'Untitled project')+'</h1><p><strong>FORECASTRA · Research Report</strong><br>Generated '+escapeHTML(new Date().toLocaleString())+'</p><h2>Research question</h2><p>'+escapeHTML(project.question||'Not provided')+'</p><h2>Research notes and findings</h2><div class="note">'+escapeHTML(project.notes||project.studentNotes||project.reviewNote||'No notes recorded.')+'</div><h2>Captured context</h2><table>'+
      row('Research topic',project.topic)+row('Selected location',location.name)+row('Capture time',researchProjectDate(evidence.capturedAt))+row('Forecast source',weather.source)+row('Forecast valid time',weather.validAt)+row('Temperature',Number.isFinite(weather.temperatureC)?weather.temperatureC+' °C':null)+row('Humidity',Number.isFinite(weather.humidityPercent)?weather.humidityPercent+' %':null)+row('Precipitation',Number.isFinite(weather.precipitationMm)?weather.precipitationMm+' mm':null)+row('Wind speed',Number.isFinite(weather.windSpeedKmh)?weather.windSpeedKmh+' km/h':null)+row('Uploaded dataset',dataset.name)+row('Dataset size',dataset.rows!==undefined?dataset.rows+' rows · '+dataset.columns+' columns':null)+'</table><h2>Limitations</h2><p>'+escapeHTML(evidence.evidenceNote||'Only evidence available at the time of capture is included. Missing values are not zero. Check original data sources before drawing conclusions.')+'</p><footer>FORECASTRA is an environmental research workspace, not an official emergency authority. Forecast-grid outputs are not station observations. Research conclusions require source checking and independent validation.<br>Made by Quantum Minds.</footer></html>';
    createDownload('forecastra-research-report.html',html,'text/html');statusToast('Printable report exported. Open the HTML file and use Print → Save as PDF.');
  }
  async function importStudentResearchBackup(file) {
    if(!file)return;if(file.size>2000000){statusToast('Import file is too large (2 MB maximum).',true);return;}
    try {
      const parsed=JSON.parse(await file.text()),imported=parsed.type==='forecastra-research-project'?[parsed.project]:parsed.type==='forecastra-research-projects'?parsed.projects:[];
      if(!Array.isArray(imported)||!imported.length)throw new Error('This is not a FORECASTRA research project export.');
      const cleaned=imported.filter(item=>item&&typeof item==='object'&&String(item.title||'').trim()&&String(item.question||'').trim()).slice(0,60).map(item=>({id:workspaceId(),title:String(item.title).slice(0,120),topic:String(item.topic||'Other').slice(0,80),question:String(item.question).slice(0,700),notes:String(item.notes||'').slice(0,6000),status:'Draft',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),evidence:item.evidence&&typeof item.evidence==='object'?item.evidence:{}}));
      if(!cleaned.length)throw new Error('No valid research projects were found in the file.');
      const merged=[...cleaned,...getStudentResearchProjects()].slice(0,60);if(!workspaceWrite(STUDENT_PROJECTS_STORAGE_KEY,merged))return;
      renderStudentResearchProjectList();statusToast('Imported '+cleaned.length+' project(s) into this browser.');
    }catch(error){statusToast(error?.message||'Could not import this research file.',true);}
    finally{const input=$('studentProjectImport');if(input)input.value='';}
  }
  function compareStudentResearchProjects() {
    const selected=Array.from(document.querySelectorAll('[data-student-compare]:checked')).map(input=>input.dataset.studentCompare),output=$('studentProjectCompareOutput');if(!output)return;
    if(selected.length!==2){output.innerHTML='<div class="info-strip">Select exactly two saved projects to compare their captured evidence.</div>';return;}
    const projects=getStudentResearchProjects(),pair=selected.map(id=>projects.find(item=>item.id===id)).filter(Boolean);
    if(pair.length!==2){output.textContent='One selected project is no longer available.';return;}
    const rows=[],fields=[['Project',p=>p.title],['Location',p=>p.evidence?.location?.name],['Captured',p=>researchProjectDate(p.evidence?.capturedAt)],['Temperature (°C)',p=>p.evidence?.weather?.temperatureC],['Current precipitation (mm)',p=>p.evidence?.weather?.precipitationMm],['Humidity (%)',p=>p.evidence?.weather?.humidityPercent],['Wind speed (km/h)',p=>p.evidence?.weather?.windSpeedKmh],['Next forecast day',p=>p.evidence?.weather?.nextForecastDay],['Next forecast rain (mm)',p=>p.evidence?.weather?.nextForecastRainMm],['Uploaded dataset',p=>p.evidence?.uploadedDataset?.name]];
    fields.forEach(field=>rows.push('<tr><th>'+escapeHTML(field[0])+'</th>'+pair.map(project=>'<td>'+escapeHTML(field[1](project)??'Not captured')+'</td>').join('')+'</tr>'));
    output.innerHTML='<section class="content-card"><h3>PROJECT SNAPSHOT COMPARISON</h3><p class="muted">These are descriptive browser snapshots from different times or locations, not a statistical causal analysis.</p><div class="station-table-wrap"><table class="forecast-table"><tbody>'+rows.join('')+'</tbody></table></div></section>';
  }
  function bindStudentResearchWorkspaceEvents() {
    $('studentProjectForm')?.addEventListener('submit',saveStudentResearchProject);$('studentProjectCancel')?.addEventListener('click',resetStudentResearchForm);
    $('exportAllStudentProjects')?.addEventListener('click',exportAllStudentResearchProjects);$('compareResearchProjects')?.addEventListener('click',compareStudentResearchProjects);
    $('chooseStudentProjectImport')?.addEventListener('click',()=>$('studentProjectImport')?.click());
    $('studentProjectImport')?.addEventListener('change',event=>importStudentResearchBackup(event.target.files?.[0]));
    document.querySelectorAll('[data-student-edit]').forEach(button=>button.addEventListener('click',()=>editStudentResearchProject(button.dataset.studentEdit)));
    document.querySelectorAll('[data-student-export]').forEach(button=>button.addEventListener('click',()=>exportResearchProject(getStudentResearchProjects().find(item=>item.id===button.dataset.studentExport))));
    document.querySelectorAll('[data-student-report]').forEach(button=>button.addEventListener('click',()=>printableResearchProject(getStudentResearchProjects().find(item=>item.id===button.dataset.studentReport))));
    document.querySelectorAll('[data-student-delete]').forEach(button=>button.addEventListener('click',()=>{
      const id=button.dataset.studentDelete,project=getStudentResearchProjects().find(item=>item.id===id);if(!project||!window.confirm('Delete this saved research project from this browser?'))return;
      if(workspaceWrite(STUDENT_PROJECTS_STORAGE_KEY,getStudentResearchProjects().filter(item=>item.id!==id))){renderStudentResearchProjectList();statusToast('Research project deleted.');}
    }));
    renderStudentResearchProjectList();
  }

  function getCollegeWorkspace() {
    const value=workspaceRead(COLLEGE_WORKSPACE_STORAGE_KEY,{});
    return {institution:String(value.institution||''),department:String(value.department||''),term:String(value.term||''),projects:Array.isArray(value.projects)?value.projects.filter(item=>item&&typeof item==='object'&&typeof item.id==='string'):[]};
  }
  function saveCollegeWorkspace(workspace) {
    return workspaceWrite(COLLEGE_WORKSPACE_STORAGE_KEY,{institution:String(workspace.institution||'').slice(0,140),department:String(workspace.department||'').slice(0,120),term:String(workspace.term||'').slice(0,80),projects:Array.isArray(workspace.projects)?workspace.projects.slice(0,150):[]});
  }
  function collegeProjectCard(project) {
    const status=COLLEGE_REVIEW_STATES.includes(project.reviewStatus)?project.reviewStatus:'Planning',submission=project.source==='student submission';
    const options=COLLEGE_REVIEW_STATES.map(item=>'<option value="'+escapeHTML(item)+'" '+(item===status?'selected':'')+'>'+escapeHTML(item)+'</option>').join('');
    return '<article class="workspace-project-card college-project-card"><div class="workspace-project-top"><div><span class="workspace-eyebrow">'+(submission?'STUDENT SUBMISSION':'DEPARTMENT PROJECT')+'</span><h3>'+escapeHTML(project.title||'Untitled project')+'</h3></div><span class="workspace-status">'+escapeHTML(status)+'</span></div>'+
      '<p class="workspace-project-question">'+escapeHTML(project.question||'No research question recorded.')+'</p><div class="workspace-project-meta"><span>TEAM · '+escapeHTML(project.team||'Not assigned')+'</span><span>TOPIC · '+escapeHTML(project.topic||'General')+'</span><span>RECEIVED · '+escapeHTML(researchProjectDate(project.receivedAt||project.createdAt))+'</span><span>DUE · '+escapeHTML(project.dueDate||'Not set')+'</span></div>'+
      '<div class="college-review-controls"><label>Status<select data-college-status="'+escapeHTML(project.id)+'">'+options+'</select></label><label>Teacher review note<textarea data-college-note="'+escapeHTML(project.id)+'" rows="2" maxlength="1200" placeholder="Record feedback or next steps">'+escapeHTML(project.reviewNote||'')+'</textarea></label></div>'+
      '<div class="workspace-project-actions"><button class="secondary-btn" type="button" data-college-save-note="'+escapeHTML(project.id)+'">Save review</button><button class="secondary-btn" type="button" data-college-export-project="'+escapeHTML(project.id)+'">Export project</button><button class="secondary-btn" type="button" data-college-report="'+escapeHTML(project.id)+'">Report</button><button class="secondary-btn danger-btn" type="button" data-college-delete="'+escapeHTML(project.id)+'">Remove</button></div></article>';
  }
  function collegeWorkspacePage() {
    if(!state.studentPlusAccess)return workspaceAccessGatePage('college');
    const workspace=getCollegeWorkspace(),projects=workspace.projects,submitted=projects.filter(item=>item.source==='student submission').length;
    const active=projects.filter(item=>['Planning','Submitted','Reviewing','Revision requested'].includes(item.reviewStatus)).length,completed=projects.filter(item=>['Approved','Completed'].includes(item.reviewStatus)).length,teams=new Set(projects.map(item=>item.team).filter(Boolean)).size;
    return pageHeading('College Research Workspace','Organise department projects, import student submissions and review progress','<button class="secondary-btn" type="button" data-go="Plans & Access">Plans & Access</button>')+
      ownerPreviewSessionBar('College / Department')+
      '<div class="workspace-notice"><strong>COLLEGE PLAN · BETA WORKSPACE</strong><p>This beta is free only for the approved owner Google account. Data stays in this browser. Teachers can import student project JSON files and export a department backup for manual transfer. It is not yet a live multi-user portal or shared cloud workspace. Other accounts require a paid plan when checkout launches. Use team labels rather than student personal details.</p></div>'+
      '<section class="content-card"><div class="eyebrow">INSTITUTION PROFILE</div><h2>Department setup</h2><p class="muted">Set the name displayed on this device workspace reports.</p><form id="collegeProfileForm" class="workspace-inline-form"><label>Institution<input id="collegeInstitution" maxlength="140" value="'+escapeHTML(workspace.institution)+'" placeholder="School or college name"></label><label>Department<input id="collegeDepartment" maxlength="120" value="'+escapeHTML(workspace.department)+'" placeholder="Department / research centre"></label><label>Academic term<input id="collegeTerm" maxlength="80" value="'+escapeHTML(workspace.term)+'" placeholder="e.g. 2026–27"></label><button class="primary-btn" type="submit">Save profile</button></form></section>'+
      '<div class="workspace-metric-grid"><div class="workspace-metric"><span>PROJECTS</span><strong>'+projects.length+'</strong></div><div class="workspace-metric"><span>STUDENT SUBMISSIONS</span><strong>'+submitted+'</strong></div><div class="workspace-metric"><span>ACTIVE / IN REVIEW</span><strong>'+active+'</strong></div><div class="workspace-metric"><span>APPROVED / COMPLETED</span><strong>'+completed+'</strong></div><div class="workspace-metric"><span>TEAMS</span><strong>'+teams+'</strong></div></div>'+
      '<div class="workspace-layout"><section class="content-card"><div class="eyebrow">DEPARTMENT PROJECT PLANNER</div><h2>Create a project</h2><form id="collegeProjectForm" class="workspace-form"><label>Project title<input id="collegeProjectTitle" maxlength="120" required placeholder="Department research title"></label><label>Research theme<select id="collegeProjectTopic"><option>Weather & Climate</option><option>Rainfall & Floods</option><option>Drainage & Infrastructure</option><option>Cyclones & Coastal Hazards</option><option>Soil & Landslides</option><option>Climate Trends</option><option>Environmental Data Science</option></select></label><label>Research question<textarea id="collegeProjectQuestion" maxlength="700" rows="3" placeholder="Define the project objective or research question."></textarea></label><div class="workspace-two-fields"><label>Team / group label<input id="collegeProjectTeam" maxlength="80" placeholder="e.g. ENV-01"></label><label>Target date<input id="collegeProjectDue" type="date"></label></div><label>Project template<select id="collegeProjectTemplate"><option value="">Choose a template…</option><option value="rainfall">Rainfall & urban drainage</option><option value="river">River observations & flood evidence</option><option value="cyclone">Cyclone & coastal exposure</option></select></label><div class="report-actions"><button class="secondary-btn" type="button" id="applyCollegeTemplate">Use template</button><button class="primary-btn" type="submit">Add department project</button></div></form></section>'+
      '<section class="content-card"><div class="eyebrow">STUDENT WORK HANDOFF</div><h2>Import student projects</h2><p class="muted">Students can export a project from the Student Research Workspace. Import those JSON files here to review them on this device.</p><div class="workspace-toolbar"><button class="primary-btn" type="button" id="chooseCollegeImports">Import student JSON</button><input id="collegeImportFiles" type="file" accept=".json,application/json" multiple hidden><button class="secondary-btn" type="button" id="exportCollegeWorkspace">Export department backup</button><button class="secondary-btn" type="button" id="chooseCollegeBackup">Restore backup</button><input id="collegeBackupImport" type="file" accept=".json,application/json" hidden></div><div class="info-strip">Import checks the FORECASTRA project format. It does not verify student identity, academic authorship or payment status.</div></section></div>'+
      '<section class="content-card"><div class="section-heading"><div><div class="eyebrow">TEACHER / DEPARTMENT REVIEW</div><h2>Project tracker</h2><p class="muted">Update status, leave feedback and export individual projects.</p></div><span class="status-pill" id="collegeProjectCount">'+projects.length+' projects</span></div><div id="collegeProjectList" class="workspace-project-list"></div></section>';
  }
  function renderCollegeProjectList() {
    const output=$('collegeProjectList');if(!output)return;
    const projects=getCollegeWorkspace().projects.slice().sort((a,b)=>String(b.receivedAt||b.createdAt||'').localeCompare(String(a.receivedAt||a.createdAt||'')));
    if($('collegeProjectCount'))$('collegeProjectCount').textContent=projects.length+' projects';
    output.innerHTML=projects.length?projects.map(collegeProjectCard).join(''):'<div class="workspace-empty"><strong>No department projects yet</strong><p>Create a department project or import student project JSON files to begin the review workflow.</p></div>';
  }
  function applyCollegeResearchTemplate() {
    const templates={
      rainfall:{title:'Rainfall and urban drainage evidence study',topic:'Rainfall & Floods',question:'How do rainfall observations, drainage context and available flood records vary across the selected study area? Identify missing evidence and avoid treating screening indicators as calibrated flood probabilities.'},
      river:{title:'River-level observations and flood evidence review',topic:'Rainfall & Floods',question:'What do the available river-level records show over the selected period? Compare timestamps, station coverage, missing observations and official warning context.'},
      cyclone:{title:'Cyclone track and coastal exposure study',topic:'Cyclones & Coastal Hazards',question:'How do historical cyclone tracks relate to the selected coastal study area? Distinguish observed track records from forecasts and avoid inferring local impact without supporting exposure data.'}
    };
    const item=templates[$('collegeProjectTemplate')?.value];if(!item){statusToast('Choose a research template first.',true);return;}
    $('collegeProjectTitle').value=item.title;$('collegeProjectTopic').value=item.topic;$('collegeProjectQuestion').value=item.question;statusToast('Research template added to the project form.');
  }
  function saveCollegeDepartmentProfile(event) {
    event.preventDefault();const workspace=getCollegeWorkspace();
    workspace.institution=$('collegeInstitution')?.value?.trim()||'';workspace.department=$('collegeDepartment')?.value?.trim()||'';workspace.term=$('collegeTerm')?.value?.trim()||'';
    if(saveCollegeWorkspace(workspace))statusToast('Department profile saved on this device.');
  }
  function addCollegeDepartmentProject(event) {
    event.preventDefault();const workspace=getCollegeWorkspace(),title=$('collegeProjectTitle')?.value?.trim()||'';if(!title){statusToast('Enter a project title first.',true);return;}
    workspace.projects.unshift({id:workspaceId(),title:title.slice(0,120),topic:$('collegeProjectTopic')?.value||'Other',question:($('collegeProjectQuestion')?.value||'').trim().slice(0,700),team:($('collegeProjectTeam')?.value||'').trim().slice(0,80),dueDate:$('collegeProjectDue')?.value||'',reviewStatus:'Planning',reviewNote:'',source:'department project',createdAt:new Date().toISOString(),receivedAt:new Date().toISOString(),evidence:null});
    workspace.projects=workspace.projects.slice(0,150);if(!saveCollegeWorkspace(workspace))return;
    $('collegeProjectForm')?.reset();renderCollegeProjectList();statusToast('Department project added.');
  }
  async function importCollegeStudentProjects(files) {
    if(!files?.length)return;const workspace=getCollegeWorkspace();let added=0,errors=[];
    for(const file of Array.from(files).slice(0,30)) {
      if(file.size>2000000){errors.push(file.name+': larger than 2 MB');continue;}
      try {
        const parsed=JSON.parse(await file.text()),items=parsed.type==='forecastra-research-project'?[parsed.project]:parsed.type==='forecastra-research-projects'?parsed.projects:[];
        if(!Array.isArray(items)||!items.length)throw new Error('not a FORECASTRA project export');
        for(const item of items.slice(0,60))if(item&&typeof item==='object'&&String(item.title||'').trim()){
          workspace.projects.unshift({id:workspaceId(),title:String(item.title).slice(0,120),topic:String(item.topic||'Other').slice(0,80),question:String(item.question||'').slice(0,700),team:'Imported student project',dueDate:'',reviewStatus:'Submitted',reviewNote:'',source:'student submission',createdAt:String(item.createdAt||new Date().toISOString()),receivedAt:new Date().toISOString(),evidence:item.evidence&&typeof item.evidence==='object'?item.evidence:{},studentNotes:String(item.notes||'').slice(0,6000)});added++;
        }
      }catch(error){errors.push(file.name+': '+(error?.message||'could not import'));}
    }
    workspace.projects=workspace.projects.slice(0,150);if(added&&!saveCollegeWorkspace(workspace))return;renderCollegeProjectList();
    statusToast(added?'Imported '+added+' student project(s).'+(errors.length?' Some files were skipped.':''):errors.join(' · ')||'No valid student projects were found.',!added);
  }

  async function importCollegeWorkspaceBackup(file) {
    if(!file)return;if(file.size>4000000){statusToast('Workspace backup is too large (4 MB maximum).',true);return;}
    try{
      const parsed=JSON.parse(await file.text());
      if(parsed.type!=='forecastra-college-workspace'||!parsed.workspace||!Array.isArray(parsed.workspace.projects))throw new Error('This is not a FORECASTRA College Workspace backup.');
      if(!window.confirm('Restore this backup and replace the current College Workspace stored in this browser?'))return;
      const incoming=parsed.workspace,projects=incoming.projects.filter(item=>item&&typeof item==='object'&&String(item.title||'').trim()).slice(0,150).map(item=>({
        id:workspaceId(),title:String(item.title).slice(0,120),topic:String(item.topic||'Other').slice(0,80),question:String(item.question||'').slice(0,700),
        team:String(item.team||'').slice(0,80),dueDate:/^\d{4}-\d{2}-\d{2}$/.test(String(item.dueDate||''))?String(item.dueDate):'',
        reviewStatus:COLLEGE_REVIEW_STATES.includes(item.reviewStatus)?item.reviewStatus:'Planning',reviewNote:String(item.reviewNote||'').slice(0,1200),
        source:item.source==='student submission'?'student submission':'department project',
        createdAt:String(item.createdAt||new Date().toISOString()),receivedAt:String(item.receivedAt||new Date().toISOString()),
        updatedAt:String(item.updatedAt||new Date().toISOString()),studentNotes:String(item.studentNotes||'').slice(0,6000),
        evidence:item.evidence&&typeof item.evidence==='object'?item.evidence:null
      }));
      const workspace={institution:String(incoming.institution||'').slice(0,140),department:String(incoming.department||'').slice(0,120),term:String(incoming.term||'').slice(0,80),projects};
      if(saveCollegeWorkspace(workspace)){renderPage();statusToast('College workspace backup restored.');}
    }catch(error){statusToast(error?.message||'Could not restore this workspace backup.',true);}
    finally{const input=$('collegeBackupImport');if(input)input.value='';}
  }

  function exportCollegeDepartmentWorkspace() {
    const workspace=getCollegeWorkspace();createDownload('forecastra-college-workspace-backup.json',JSON.stringify({app:'FORECASTRA · Quantum Minds',type:'forecastra-college-workspace',schemaVersion:1,exportedAt:new Date().toISOString(),workspace},null,2),'application/json');
  }
  function bindCollegeWorkspaceEvents() {
    $('collegeProfileForm')?.addEventListener('submit',saveCollegeDepartmentProfile);$('collegeProjectForm')?.addEventListener('submit',addCollegeDepartmentProject);
    $('applyCollegeTemplate')?.addEventListener('click',applyCollegeResearchTemplate);$('chooseCollegeImports')?.addEventListener('click',()=>$('collegeImportFiles')?.click());
    $('collegeImportFiles')?.addEventListener('change',event=>importCollegeStudentProjects(event.target.files));$('exportCollegeWorkspace')?.addEventListener('click',exportCollegeDepartmentWorkspace);
    $('chooseCollegeBackup')?.addEventListener('click',()=>$('collegeBackupImport')?.click());$('collegeBackupImport')?.addEventListener('change',event=>importCollegeWorkspaceBackup(event.target.files?.[0]));
    document.querySelectorAll('[data-college-status]').forEach(select=>select.addEventListener('change',()=>{
      const workspace=getCollegeWorkspace(),project=workspace.projects.find(item=>item.id===select.dataset.collegeStatus);if(!project)return;
      project.reviewStatus=COLLEGE_REVIEW_STATES.includes(select.value)?select.value:'Planning';project.updatedAt=new Date().toISOString();
      if(saveCollegeWorkspace(workspace)){renderCollegeProjectList();statusToast('Project status updated.');}
    }));
    document.querySelectorAll('[data-college-save-note]').forEach(button=>button.addEventListener('click',()=>{
      const workspace=getCollegeWorkspace(),project=workspace.projects.find(item=>item.id===button.dataset.collegeSaveNote);if(!project)return;
      project.reviewNote=($('collegeProjectList')?.querySelector('[data-college-note="'+project.id+'"]')?.value||'').trim().slice(0,1200);project.updatedAt=new Date().toISOString();
      if(saveCollegeWorkspace(workspace)){renderCollegeProjectList();statusToast('Review note saved.');}
    }));
    document.querySelectorAll('[data-college-report]').forEach(button=>button.addEventListener('click',()=>{const project=getCollegeWorkspace().projects.find(item=>item.id===button.dataset.collegeReport);if(project)printableResearchProject(project);}));
    document.querySelectorAll('[data-college-export-project]').forEach(button=>button.addEventListener('click',()=>{
      const project=getCollegeWorkspace().projects.find(item=>item.id===button.dataset.collegeExportProject);
      if(project)exportResearchProject({id:project.id,title:project.title,topic:project.topic,question:project.question,notes:project.studentNotes||project.reviewNote||'',createdAt:project.createdAt,updatedAt:project.updatedAt,evidence:project.evidence||{}});
    }));
    document.querySelectorAll('[data-college-delete]').forEach(button=>button.addEventListener('click',()=>{
      if(!window.confirm('Remove this project from the department workspace on this device?'))return;
      const workspace=getCollegeWorkspace();workspace.projects=workspace.projects.filter(item=>item.id!==button.dataset.collegeDelete);
      if(saveCollegeWorkspace(workspace)){renderCollegeProjectList();statusToast('Project removed from this device.');}
    }));
    renderCollegeProjectList();
  }

  function plansPage() {
    const translations = {
      en: {
        title:'Plans & Access', subtitle:'Keep essential public weather and safety information open. Add deeper research capability for students and institutions.',
        preview:'PREVIEW ONLY', previewText:'Core public monitoring stays free with fair-use limits. Ten specialist modules are reserved for Student Plus; all other monitoring and essential research pages remain available in Free. Student Plus entitlement is verified by Supabase. Paid checkout is not enabled yet.',
        current:'CURRENTLY ACTIVE', freeTitle:'Free Public Access', freePrice:'₹0 · always free', freeDesc:'The public FORECASTRA workspace remains open without login or signup.',
        freeFeatures:['Weather forecasts, rainfall and location-based weather insights','Global Intelligence and the interactive 3D Earth globe','Climate Analytics, Historical Explorer and Event Intelligence','Weather Radar, Weather Station Network, Thermal Satellite and River Intelligence','Flood Intelligence, Landslide Screening, Traffic Impact and waterlogging guidance','Ocean & Tsunami, Disaster Monitoring, official warning links and phone notifications','Forecast Validation Centre and standard reports','Research AI: 10 questions/day and 3 AI-generated advanced graphs/day; resets at midnight IST','Free daily limits: 15 location searches, 5 historical archive queries, 3 dataset/report uploads and 3 report exports','Basic Data Laboratory: simple charts; standard reports are limited to 3 exports/day'],
        studentTag:'INDIVIDUAL STUDENTS', studentTitle:'Student Plus', studentPrice:'₹499 / year · proposed', studentDesc:'Ten specialist modules for infrastructure intelligence, scenario modelling, interactive evidence timelines, scientific reporting, flood mapping and advanced environmental research.',
        studentFeatures:['Infrastructure Intelligence · mapped roads, bridges, waterways and drainage context','What-If Scenarios · adjustable rainfall and catchment scenario modelling','Interactive Timeline · explore stored environmental evidence through time','Scientific Reports · source-aware research reports with data-quality notes','College Workspace · organise academic projects and submissions','Ensemble Forecasting · advanced multi-model comparison','Flood Inundation Mapping · specialist flood-spread analysis','Multi-Hazard Interaction · combined hazard research','Environmental Digital Twin · advanced spatial context workspace','Student Research Workspace · save projects, methods, evidence and findings'],
        studentAction:'Copy Student Plus enquiry', studentOpen:'Open Student Research Workspace',
        collegeTag:'SCHOOLS & COLLEGES', collegeTitle:'College / Department', collegePrice:'₹15,000–₹25,000 / year · proposed', collegeDesc:'A working department prototype to organise projects and review imported student submissions.',
        collegeFeatures:['Includes all Student Plus specialist monitoring and research modules','Set an institution, department and academic term profile on this device','Create department research projects with teams, target dates and research questions','Import student project JSON exports as submissions for teacher review','Track project status from Submitted and Reviewing to Approved or Revision requested','Record teacher feedback and export individual project files','Export a department workspace backup for manual transfer between devices'],
        collegeAction:'Copy college enquiry', collegeOpen:'Open College Workspace',
        campusTag:'LARGER INSTITUTIONS', campusTitle:'Campus / Enterprise', campusPrice:'Custom proposal', campusDesc:'For universities and multi-department research groups.',
        campusFeatures:['Department-specific research environments','Custom dashboards and approved data integrations','API access with documented usage limits','Cross-department collaboration and onboarding'],
        noteTitle:'Important before launch', note:'Only the ten listed specialist modules are Plus-gated. All other monitoring, forecast, map and research pages remain in Free with daily fair-use caps. AI question and graph quotas are checked by the Supabase function; location, history, upload and export counters are stored in this browser and can be reset by clearing site data. Official safety information stays free. Paid checkout and subscription verification are not launched; listed prices are proposals. Workspace data in this beta is stored locally, with manual JSON transfer.',
        safetyTitle:'Public safety stays free', safety:'Official warning links, essential hazard information and public safety guidance will never be hidden behind a subscription.',
        statusTitle:'Your current access', status:'Free Public Access · no account required', statusNote:'No subscription is active on this preview, and no payment is being collected.'
      },
      ta: {
        title:'திட்டங்கள் மற்றும் அணுகல்', subtitle:'அத்தியாவசிய வானிலை மற்றும் பாதுகாப்புத் தகவல்கள் அனைவருக்கும் இலவசமாகக் கிடைக்கும். மாணவர்கள் மற்றும் கல்வி நிறுவனங்களுக்கு கூடுதல் ஆய்வு வசதிகள் திட்டமிடப்படுகின்றன.',
        preview:'முன்னோட்டம் மட்டும்', previewText:'அத்தியாவசிய பொது கண்காணிப்பு இலவசமாகக் கிடைக்கும்; தினசரி வரம்புகள் பொருந்தும். பத்து சிறப்பு தொகுதிகள் Student Plus-க்கு ஒதுக்கப்பட்டுள்ளன. பிற கண்காணிப்பு மற்றும் அத்தியாவசிய ஆய்வுக் கருவிகள் Free-இல் கிடைக்கும். கட்டணம் இன்னும் தொடங்கப்படவில்லை.',
        current:'தற்போது கிடைக்கிறது', freeTitle:'பொது இலவச அணுகல்', freePrice:'₹0 · எப்போதும் இலவசம்', freeDesc:'FORECASTRA பொதுத் தளத்தை உள்நுழைவு அல்லது பதிவு இல்லாமல் பயன்படுத்தலாம்.',
        freeFeatures:['வானிலை முன்னறிவிப்பு, மழைப்பொழிவு மற்றும் இட அடிப்படையிலான வானிலை நுண்ணறிவு','உலகளாவிய நுண்ணறிவு மற்றும் ஊடாடும் 3D பூமி உருண்டை','காலநிலை பகுப்பாய்வு, வரலாற்று ஆய்வு மற்றும் நிகழ்வு நுண்ணறிவு','வானிலை ரேடார், வானிலை நிலைய வலைப்பின்னல், வெப்ப செயற்கைக்கோள் மற்றும் நதி நுண்ணறிவு','வெள்ள நுண்ணறிவு, நிலச்சரிவு ஆய்வு, போக்குவரத்து மற்றும் நீர்த்தேக்க வழிகாட்டுதல்','கடல் மற்றும் சுனாமி, பேரிடர் கண்காணிப்பு, அதிகாரப்பூர்வ எச்சரிக்கைகள் மற்றும் தொலைபேசி அறிவிப்புகள்','Forecast Validation மற்றும் அடிப்படை அறிக்கைகள்','Research AI: நாளுக்கு 10 கேள்விகள் மற்றும் 3 AI மேம்பட்ட வரைபடங்கள்; நள்ளிரவு IST-இல் மீட்டமைக்கப்படும்','Free தினசரி வரம்புகள்: 15 இடத் தேடல்கள், 5 வரலாற்றுத் தரவுத் தேடல்கள், 3 தரவு/அறிக்கை பதிவேற்றங்கள், 3 அறிக்கை ஏற்றுமதிகள்','Data Laboratory-யில் எளிய வரைபடங்கள்; அறிக்கை ஏற்றுமதி நாளுக்கு 3 முறை மட்டுமே'],
        studentTag:'தனிப்பட்ட மாணவர்கள்', studentTitle:'Student Plus', studentPrice:'₹499 / ஆண்டு · முன்மொழிவு', studentDesc:'உள்கட்டமைப்பு நுண்ணறிவு, மழைச் சூழல் கணிப்புகள், காலவரிசை, அறிவியல் அறிக்கைகள் மற்றும் மேம்பட்ட சுற்றுச்சூழல் ஆய்வுக்கான பத்து சிறப்பு தொகுதிகள்.',
        studentFeatures:['Infrastructure Intelligence · சாலைகள், பாலங்கள், நீர்வழிகள் மற்றும் வடிகால் சூழல்','What-If Scenarios · மழை மற்றும் நீர்ப்பிடிப்பு சூழல் மாதிரிகள்','Interactive Timeline · காலப்போக்கில் சுற்றுச்சூழல் ஆதாரங்களை ஆராய்தல்','Scientific Reports · தரவு தரக் குறிப்புகளுடன் அறிவியல் அறிக்கைகள்','College Workspace · கல்வித் திட்டங்கள் மற்றும் சமர்ப்பிப்புகளை ஒழுங்குபடுத்துதல்','Ensemble Forecasting · பல மாதிரி முன்னறிவிப்பு ஒப்பீடு','Flood Inundation Mapping · மேம்பட்ட வெள்ளப் பரவல் பகுப்பாய்வு','Multi-Hazard Interaction · பல பேரிடர் தொடர்பு ஆய்வு','Environmental Digital Twin · மேம்பட்ட இடவியல் பணியிடம்','Student Research Workspace · திட்டங்கள், முறைகள், ஆதாரங்கள் மற்றும் முடிவுகளைச் சேமித்தல்'],
        studentAction:'Student Plus விசாரணை உரையை நகலெடு', studentOpen:'மாணவர் ஆய்வுப் பணியிடத்தைத் திற',
        collegeTag:'பள்ளிகள் மற்றும் கல்லூரிகள்', collegeTitle:'கல்லூரி / துறைத் திட்டம்', collegePrice:'₹15,000–₹25,000 / ஆண்டு · முன்மொழிவு', collegeDesc:'திட்டங்களை ஒழுங்குபடுத்தவும் மாணவர் சமர்ப்பிப்புகளை மதிப்பாய்வு செய்யவும் உதவும் துறைப் பணியிட முன்னோட்டம்.',
        collegeFeatures:['Student Plus-இன் அனைத்து சிறப்பு கண்காணிப்பு மற்றும் ஆய்வுக் கருவிகளும் அடங்கும்','இந்த சாதனத்தில் நிறுவனம், துறை மற்றும் கல்வியாண்டு விவரங்களை அமைத்தல்','குழு, இலக்கு தேதி மற்றும் ஆய்வுக் கேள்வியுடன் துறைத் திட்டங்களை உருவாக்குதல்','மாணவர் JSON திட்டங்களை சமர்ப்பிப்புகளாக இறக்குமதி செய்தல்','சமர்ப்பிக்கப்பட்டது, மதிப்பாய்வு மற்றும் ஒப்புதல் போன்ற நிலைகளை கண்காணித்தல்','ஆசிரியர் கருத்துகளைச் சேர்த்து தனிப்பட்ட திட்டக் கோப்புகளை ஏற்றுமதி செய்தல்','சாதனங்களுக்கு இடையில் கைமுறையாக மாற்ற துறை காப்புப்பிரதியை ஏற்றுமதி செய்தல்'],
        collegeAction:'கல்லூரி விசாரணை உரையை நகலெடு', collegeOpen:'கல்லூரி பணியிடத்தைத் திற',
        campusTag:'பெரிய கல்வி நிறுவனங்கள்', campusTitle:'Campus / Enterprise', campusPrice:'தனிப்பயன் முன்மொழிவு', campusDesc:'பல துறைகள் அல்லது பல்கலைக்கழக ஆய்வுக் குழுக்களுக்காக.',
        campusFeatures:['துறைக்கேற்ற ஆய்வு சூழல்கள்','தனிப்பயன் டாஷ்போர்டுகள் மற்றும் அனுமதிக்கப்பட்ட தரவு இணைப்புகள்','வரையறுக்கப்பட்ட பயன்பாட்டு அளவுகளுடன் API அணுகல்','துறைகளுக்கு இடையிலான ஒத்துழைப்பு மற்றும் தொடக்கப் பயிற்சி'],
        noteTitle:'தொடங்குவதற்கு முன் முக்கிய குறிப்பு', note:'பொது Free திட்டத்தை உள்நுழையாமல் பயன்படுத்தலாம். Student Plus மற்றும் College கருவிகள் கட்டணத் திட்ட அம்சங்களாகக் காட்டப்படுகின்றன; ஆனால் கட்டண வசதியும் சந்தா சரிபார்ப்பும் இன்னும் தொடங்கப்படவில்லை. இலவச முன்னோட்டம் அங்கீகரிக்கப்பட்ட ஒரே Google கணக்கிற்கு மட்டுமே. இந்த பீட்டா பணியிடத் தரவு சாதனத்தில் உள்ளூராகச் சேமிக்கப்படும்; JSON பரிமாற்றம் நேரடி மேக ஒத்திசைவு அல்ல. காட்டப்பட்ட விலைகள் முன்மொழிவுகள் மட்டுமே.',
        safetyTitle:'பொது பாதுகாப்புத் தகவல்கள் எப்போதும் இலவசம்', safety:'அதிகாரப்பூர்வ எச்சரிக்கை இணைப்புகள், அத்தியாவசிய பேரிடர் தகவல்கள் மற்றும் பாதுகாப்பு வழிகாட்டுதல்கள் சந்தா கட்டணத்திற்குள் மறைக்கப்படமாட்டாது.',
        statusTitle:'உங்கள் தற்போதைய அணுகல்', status:'பொது இலவச அணுகல் · கணக்கு தேவையில்லை', statusNote:'இந்த முன்னோட்டத்தில் எந்தச் சந்தாவும் செயல்பாட்டில் இல்லை; கட்டணம் வசூலிக்கப்படவில்லை.'
      },
      hi: {
        title:'योजनाएँ और पहुँच', subtitle:'ज़रूरी सार्वजनिक मौसम और सुरक्षा जानकारी सभी के लिए खुली रहेगी। विद्यार्थियों और संस्थानों के लिए उन्नत शोध सुविधाएँ प्रस्तावित हैं।',
        preview:'केवल पूर्वावलोकन', previewText:'आवश्यक सार्वजनिक निगरानी मुफ़्त रहेगी और दैनिक उपयोग सीमाएँ लागू होंगी। दस विशेषज्ञ मॉड्यूल Student Plus में उपलब्ध होंगे; अन्य निगरानी और ज़रूरी शोध सुविधाएँ Free में रहेंगी। भुगतान सुविधा अभी शुरू नहीं हुई है।',
        current:'अभी उपलब्ध', freeTitle:'निःशुल्क सार्वजनिक पहुँच', freePrice:'₹0 · हमेशा निःशुल्क', freeDesc:'FORECASTRA का सार्वजनिक कार्यक्षेत्र बिना लॉगिन या साइनअप के खुला रहेगा।',
        freeFeatures:['मौसम पूर्वानुमान, वर्षा और स्थान-आधारित मौसम जानकारी','Global Intelligence और इंटरैक्टिव 3D Earth ग्लोब','Climate Analytics, Historical Explorer और Event Intelligence','Weather Radar, Weather Station Network, Thermal Satellite और River Intelligence','Flood Intelligence, Landslide Screening, Traffic Impact और जलभराव मार्गदर्शन','Ocean & Tsunami, Disaster Monitoring, आधिकारिक चेतावनी लिंक और फोन सूचनाएँ','Forecast Validation और मानक रिपोर्ट','Research AI: प्रतिदिन 10 प्रश्न और 3 AI-जनित उन्नत ग्राफ़; IST आधी रात को रीसेट','Free दैनिक सीमाएँ: 15 स्थान खोज, 5 ऐतिहासिक आर्काइव प्रश्न, 3 डेटा/रिपोर्ट अपलोड और 3 रिपोर्ट एक्सपोर्ट','Data Laboratory में सरल चार्ट; रिपोर्ट एक्सपोर्ट प्रतिदिन 3 तक सीमित'],
        studentTag:'व्यक्तिगत विद्यार्थी', studentTitle:'Student Plus', studentPrice:'₹499 / वर्ष · प्रस्तावित', studentDesc:'इन्फ्रास्ट्रक्चर इंटेलिजेंस, वर्षा परिदृश्य, इंटरैक्टिव टाइमलाइन, वैज्ञानिक रिपोर्ट और उन्नत पर्यावरणीय शोध के लिए दस विशेषज्ञ मॉड्यूल।',
        studentFeatures:['Infrastructure Intelligence · सड़क, पुल, जलमार्ग और ड्रेनेज संदर्भ','What-If Scenarios · वर्षा और जलग्रहण परिदृश्य मॉडलिंग','Interactive Timeline · समय के साथ पर्यावरणीय साक्ष्य देखें','Scientific Reports · डेटा गुणवत्ता नोट्स सहित स्रोत-आधारित रिपोर्ट','College Workspace · शैक्षणिक परियोजनाएँ और प्रस्तुतियाँ व्यवस्थित करें','Ensemble Forecasting · उन्नत बहु-मॉडल तुलना','Flood Inundation Mapping · विशेषज्ञ बाढ़-फैलाव विश्लेषण','Multi-Hazard Interaction · संयुक्त आपदा अनुसंधान','Environmental Digital Twin · उन्नत स्थानिक कार्यक्षेत्र','Student Research Workspace · प्रोजेक्ट, विधियाँ, साक्ष्य और निष्कर्ष सहेजें'],
        studentAction:'Student Plus पूछताछ संदेश कॉपी करें', studentOpen:'Student Research Workspace खोलें',
        collegeTag:'स्कूल और कॉलेज', collegeTitle:'कॉलेज / विभाग', collegePrice:'₹15,000–₹25,000 / वर्ष · प्रस्तावित', collegeDesc:'विभागीय प्रोजेक्ट व्यवस्थित करने और आयातित विद्यार्थी प्रोजेक्ट की समीक्षा करने का कार्यशील प्रोटोटाइप।',
        collegeFeatures:['Student Plus के सभी विशेषज्ञ निगरानी और शोध मॉड्यूल शामिल हैं','इस डिवाइस पर संस्थान, विभाग और शैक्षणिक अवधि की जानकारी सेट करें','टीम, लक्ष्य तिथि और शोध प्रश्न के साथ विभागीय प्रोजेक्ट बनाएँ','विद्यार्थियों के JSON प्रोजेक्ट आयात करके समीक्षा करें','जमा, समीक्षा, स्वीकृत और संशोधन आवश्यक जैसी स्थिति ट्रैक करें','शिक्षक प्रतिक्रिया जोड़ें और प्रोजेक्ट निर्यात करें','डिवाइसों के बीच मैन्युअल ट्रांसफर के लिए विभागीय बैकअप निर्यात करें'],
        collegeAction:'कॉलेज पूछताछ संदेश कॉपी करें', collegeOpen:'College Workspace खोलें',
        campusTag:'बड़े संस्थान', campusTitle:'Campus / Enterprise', campusPrice:'कस्टम प्रस्ताव', campusDesc:'विश्वविद्यालयों और कई विभागों वाले शोध समूहों के लिए।',
        campusFeatures:['विभाग-विशिष्ट शोध वातावरण','कस्टम डैशबोर्ड और स्वीकृत डेटा एकीकरण','निर्धारित उपयोग सीमा के साथ API पहुँच','विभागों के बीच सहयोग और प्रशिक्षण'],
        noteTitle:'शुरू करने से पहले महत्वपूर्ण जानकारी', note:'सार्वजनिक Free योजना बिना लॉगिन उपलब्ध रहेगी। Student Plus और College उपकरण सशुल्क योजना की सुविधाओं के रूप में दिखाए गए हैं, लेकिन भुगतान और सदस्यता सत्यापन अभी शुरू नहीं हुए हैं। निःशुल्क पूर्वावलोकन केवल एक स्वीकृत Google खाते के लिए है। इस बीटा में वर्कस्पेस डेटा इसी डिवाइस पर सहेजा जाता है; JSON ट्रांसफर लाइव क्लाउड सहयोग नहीं है। दिखाई गई कीमतें केवल प्रस्ताव हैं।',
        safetyTitle:'सार्वजनिक सुरक्षा हमेशा निःशुल्क', safety:'आधिकारिक चेतावनी लिंक, ज़रूरी आपदा जानकारी और सुरक्षा मार्गदर्शन को कभी सदस्यता के पीछे नहीं रखा जाएगा।',
        statusTitle:'आपकी वर्तमान पहुँच', status:'निःशुल्क सार्वजनिक पहुँच · खाते की आवश्यकता नहीं', statusNote:'इस पूर्वावलोकन में कोई सदस्यता सक्रिय नहीं है और कोई भुगतान एकत्र नहीं किया जा रहा है।'
      }
    };
    const t=translations[state.settings.language]||translations.en;
    const list=items=>items.map(item=>'<li>'+item+'</li>').join('');
    return pageHeading(t.title,t.subtitle)+
      '<section class="plans-page">'+
        '<div class="plans-preview-banner"><span class="plans-preview-chip">'+t.preview+'</span><p>'+t.previewText+'</p></div>'+
        ownerPreviewStatusPanel()+
        '<div class="plans-current-card"><div><span class="plans-eyebrow">'+t.current+'</span><h2>'+t.freeTitle+'</h2><p>'+t.freeDesc+'</p><ul>'+list(t.freeFeatures)+'</ul></div><div class="plans-current-price">'+t.freePrice+'</div></div>'+
        '<div class="plans-tier-grid">'+
          '<article class="plans-tier-card plans-student-card"><div class="plans-eyebrow">'+t.studentTag+'</div><h2>'+t.studentTitle+'</h2><div class="plans-price">'+t.studentPrice+'</div><p>'+t.studentDesc+'</p><ul>'+list(t.studentFeatures)+'</ul><div class="plans-card-actions"><button class="primary-btn" type="button" data-open-workspace="student">'+t.studentOpen+'</button><button class="secondary-btn" type="button" data-plan-copy="student">'+t.studentAction+'</button></div></article>'+
          '<article class="plans-tier-card plans-college-card"><div class="plans-eyebrow">'+t.collegeTag+'</div><h2>'+t.collegeTitle+'</h2><div class="plans-price">'+t.collegePrice+'</div><p>'+t.collegeDesc+'</p><ul>'+list(t.collegeFeatures)+'</ul><div class="plans-card-actions"><button class="primary-btn" type="button" data-open-workspace="college">'+t.collegeOpen+'</button><button class="secondary-btn" type="button" data-plan-copy="college">'+t.collegeAction+'</button></div></article>'+
          '<article class="plans-tier-card plans-campus-card"><div class="plans-eyebrow">'+t.campusTag+'</div><h2>'+t.campusTitle+'</h2><div class="plans-price">'+t.campusPrice+'</div><p>'+t.campusDesc+'</p><ul>'+list(t.campusFeatures)+'</ul><span class="plans-coming-soon">'+t.preview+'</span></article>'+
        '</div>'+
        '<div class="plans-info-grid"><section class="content-card"><h3>'+t.statusTitle+'</h3><strong>'+(state.studentPlusAccess?'Student Plus · active':t.status)+'</strong><p>'+(state.studentPlusAccess?'Your verified account has Student Plus access.':'Student Plus access is checked securely by Supabase. Paid checkout is not enabled yet.')+'</p></section><section class="content-card"><h3>'+t.safetyTitle+'</h3><p>'+t.safety+'</p></section></div>'+
        '<section class="content-card plans-launch-note"><h3>'+t.noteTitle+'</h3><p>'+t.note+'</p></section>'+
      '</section>';
  }
  async function copyPlanRequest(kind) {
    const language=state.settings.language||'en';
    const messages={
      en:{student:'Hello, I would like to know when FORECASTRA Student Plus will be available. Please share the final features, confirmed price and the safe process for a parent or guardian to review it. This is an enquiry only; no payment has been made.',college:'Hello, our school/college is interested in a FORECASTRA institutional research plan. Please share the confirmed features, seat limits, final pricing, data terms and the process for an authorised institution representative to review it. This is an enquiry only; no payment has been made.'},
      ta:{student:'வணக்கம், FORECASTRA Student Plus எப்போது கிடைக்கும் என்பதை அறிய விரும்புகிறேன். இறுதி வசதிகள், உறுதிசெய்யப்பட்ட விலை மற்றும் பெற்றோர் அல்லது பாதுகாவலர் பரிசீலிக்க வேண்டிய பாதுகாப்பான நடைமுறையைப் பகிரவும். இது ஒரு விசாரணை மட்டுமே; எந்தக் கட்டணமும் செலுத்தப்படவில்லை.',college:'வணக்கம், எங்கள் பள்ளி/கல்லூரி FORECASTRA நிறுவன ஆய்வுத் திட்டத்தில் ஆர்வமாக உள்ளது. உறுதிசெய்யப்பட்ட வசதிகள், பயனர் எண்ணிக்கை, இறுதி விலை, தரவு விதிமுறைகள் மற்றும் அங்கீகரிக்கப்பட்ட நிறுவனப் பிரதிநிதி பரிசீலிக்க வேண்டிய நடைமுறையைப் பகிரவும். இது ஒரு விசாரணை மட்டுமே; எந்தக் கட்டணமும் செலுத்தப்படவில்லை.'},
      hi:{student:'नमस्ते, मैं जानना चाहता/चाहती हूँ कि FORECASTRA Student Plus कब उपलब्ध होगा। कृपया अंतिम सुविधाएँ, पुष्टि की गई कीमत और अभिभावक द्वारा समीक्षा की सुरक्षित प्रक्रिया साझा करें। यह केवल पूछताछ है; कोई भुगतान नहीं किया गया है।',college:'नमस्ते, हमारा स्कूल/कॉलेज FORECASTRA संस्थागत शोध योजना में रुचि रखता है। कृपया पुष्टि की गई सुविधाएँ, सीट सीमा, अंतिम कीमत, डेटा शर्तें और अधिकृत संस्थान प्रतिनिधि के लिए समीक्षा प्रक्रिया साझा करें। यह केवल पूछताछ है; कोई भुगतान नहीं किया गया है।'}
    };
    const message=(messages[language]||messages.en)[kind==='college'?'college':'student'];
    try {
      if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(message);statusToast(language==='ta'?'விசாரணை உரை நகலெடுக்கப்பட்டது.':language==='hi'?'पूछताछ संदेश कॉपी हो गया।':'Enquiry message copied.');return;}
      const helper=document.createElement('textarea');helper.value=message;helper.setAttribute('readonly','');helper.style.position='fixed';helper.style.opacity='0';document.body.appendChild(helper);helper.select();
      const copied=document.execCommand('copy');helper.remove();
      if(copied){statusToast(language==='ta'?'விசாரணை உரை நகலெடுக்கப்பட்டது.':language==='hi'?'पूछताछ संदेश कॉपी हो गया।':'Enquiry message copied.');}
      else window.prompt('Copy this enquiry message:',message);
    } catch(error) {
      window.prompt('Copy this enquiry message:',message);
    }
  }

  function officialWarningStatusNotice() {
    const meta=state.indiaWarningMeta||{},tamil=state.tamilWarningMeta||{};
    const checked=meta.checkedAt?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(meta.checkedAt)):'Not checked in this session';
    const processed=Number.isFinite(Number(meta.recordsUpserted))?' · '+Number(meta.recordsUpserted)+' bulletins processed in last check':'';
    const nationalState=meta.error?'All-India feed check failed':meta.stale?'All-India feed stale; saved records retained':meta.ok?'All-India CAP checked '+checked+processed:'All-India feed not yet verified';
    const tamilState=tamil.error?'Tamil Nadu feed check failed':tamil.ok?'Tamil Nadu CAP feed checked':'Tamil Nadu feed not yet verified';
    const feedState=nationalState+' · '+tamilState;
    return '<div class="info-strip official-warning-notice" role="note"><strong>OFFICIAL WARNING COVERAGE · INDIA · GOVERNMENT CAP FEEDS</strong><br>FORECASTRA retrieves NDMA SACHET All-India and Tamil Nadu CAP/RSS bulletins. SACHET disseminates alerts from participating central and State/UT warning agencies. Each bulletin retains its original issuing sender, area, timestamps and validity. Coverage depends on what the source publishes; a missing, delayed, stale or unverified feed does not mean that no hazard exists. Earthquake catalogues report detected events and do not predict earthquakes. Always follow current instructions from the issuing authority.<br><strong>'+escapeHTML(feedState)+'</strong><br><span class="official-warning-links">INDIA OFFICIAL SOURCES: <a class="text-link" href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">NDMA SACHET ↗</a> · <a class="text-link" href="https://mausam.imd.gov.in/" target="_blank" rel="noopener noreferrer">IMD ↗</a> · <a class="text-link" href="https://ffs.india-water.gov.in/" target="_blank" rel="noopener noreferrer">CWC Flood Forecasts ↗</a> · <a class="text-link" href="https://tsunami.incois.gov.in/TEWS/" target="_blank" rel="noopener noreferrer">INCOIS Tsunami Centre ↗</a> · <a class="text-link" href="https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml" target="_blank" rel="noopener noreferrer">All-India CAP feed ↗</a></span></div>';
  }
  async function refreshIndiaOfficialWarnings(force=false) {
    if(!state.supabase)return {ok:false,error:'Supabase is not configured.'};
    const last=state.indiaWarningMeta?.checkedAt?Date.parse(state.indiaWarningMeta.checkedAt):0;
    if(!force&&state.indiaWarningMeta?.promise)return state.indiaWarningMeta.promise;
    if(!force&&last&&Date.now()-last<120000)return state.indiaWarningMeta;
    const promise=(async()=>{
      try{
        const {data,error}=await state.supabase.functions.invoke('forecastra-india-warnings',{body:{}});
        if(error)throw error;
        if(data?.error)throw new Error(data.error);
        if(data?.ok===false)throw new Error('The warning ingestion function did not confirm a successful retrieval.');
        state.indiaWarningMeta={...(data||{}),ok:true,checkedAt:data?.checkedAt||new Date().toISOString(),promise:null};
      }catch(error){
        state.indiaWarningMeta={ok:false,error:error?.message||'National feed request failed',checkedAt:new Date().toISOString(),promise:null};
      }
      return state.indiaWarningMeta;
    })();
    state.indiaWarningMeta={...(state.indiaWarningMeta||{}),promise};
    return promise;
  }
  function classifyOfficialCapRecord(item,now=Date.now()) {
    const expiry=item?.expires_at?Date.parse(item.expires_at):NaN;
    const stored=String(item?.alert_status||'unknown').toLowerCase();
    const capStatus=String(item?.cap_status||'').toLowerCase();
    const messageType=String(item?.cap_msg_type||'').toLowerCase();
    if(stored==='cancelled'||messageType==='cancel')return 'cancelled';
    if(stored==='expired'||(Number.isFinite(expiry)&&expiry<=now))return 'expired';
    if(stored==='active'&&capStatus==='actual'&&['alert','update'].includes(messageType)&&Number.isFinite(expiry)&&expiry>now)return 'active';
    return 'unknown';
  }


  function browserNotificationsEnabled(){
    try{return localStorage.getItem('forecastraPushNotifications')==='enabled';}catch{return false;}
  }
  function updateBrowserNotificationControls(){
    const button=$('toggleBrowserNotifications'),status=$('browserNotificationStatus');
    const supported=typeof window.Notification!=='undefined'&&'serviceWorker' in navigator&&'PushManager' in window;
    const enabled=state.pushServerSubscribed===true||(state.pushServerSubscribed===undefined&&browserNotificationsEnabled());
    if(button){button.textContent=enabled?'Disable phone notifications':'Enable + test this phone';button.disabled=!supported;}
    if(status){
      status.textContent=!supported?'This browser does not support Web Push. Open FORECASTRA in a supported HTTPS browser.':
        Notification.permission==='denied'?'Notifications are blocked in browser settings. Allow them for this site, then check the connection again.':
        enabled?'CONNECTED · This browser is registered for nearby hazard alerts.':
        'NOT REGISTERED · Choose Enable + test and allow the browser permission request.';
    }
    const test=$('testPushNotification'),save=$('savePushPreferences');
    if(test)test.disabled=!enabled;if(save)save.disabled=!enabled;
  }
  function pushDeviceToken(){
    const key='forecastraPushDeviceToken';
    try{
      let token=localStorage.getItem(key);
      if(!token){
        const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
        token=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
        localStorage.setItem(key,token);
      }
      return token;
    }catch(error){throw new Error('This browser cannot store a private device registration token. '+(error?.message||''));}
  }
  function pushBase64ToBytes(value){
    const padded=value.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-value.length%4)%4);
    return Uint8Array.from(atob(padded),char=>char.charCodeAt(0));
  }
  async function callHazardPush(action,fields={}){
    if(!state.supabase?.functions?.invoke)throw new Error('Supabase is not connected.');
    const result=await state.supabase.functions.invoke('forecastra-hazard-push',{body:{action,...fields}});
    if(result.error){
      let detail='';
      try{const response=result.error.context;if(response?.clone){const payload=await response.clone().json();detail=payload?.error||payload?.message||'';}}catch{}
      throw new Error(detail||result.error.message||'Hazard notification service request failed.');
    }
    if(result.data?.error)throw new Error(result.data.error);
    return result.data||{};
  }
  function pushPreferencesFromPage(){
    const radius=Number($('pushRadius')?.value||100);
    const forecastWatches=$('pushForecastWatches')?.value!=='off';
    return {radiusKm:Number.isFinite(radius)?Math.max(5,Math.min(500,radius)):100,forecastWatches};
  }
  async function persistPushSubscription(subscription,preferences=pushPreferencesFromPage(),sendTest=false){
    const data=await callHazardPush('subscribe',{
      deviceToken:pushDeviceToken(),
      subscription:subscription.toJSON(),
      location:{name:state.location.name,lat:Number(state.location.lat),lon:Number(state.location.lon)},
      radiusKm:preferences.radiusKm,
      forecastWatches:preferences.forecastWatches,
      hazardTypes:['cyclone','flood','earthquake','landslide','wildfire','storm','volcano','drought','tsunami','heatwave','other']
    });
    state.pushServerSubscribed=true;
    try{
      localStorage.setItem('forecastraPushNotifications','enabled');
      localStorage.setItem('forecastraBrowserNotifications','enabled');
      localStorage.setItem('forecastraPushPreferences',JSON.stringify(preferences));
    }catch{}
    updateBrowserNotificationControls();
    statusToast(data.message||'Phone notifications are enabled for this device.');
    if(sendTest){
      try{
        const test=await callHazardPush('test',{deviceToken:pushDeviceToken()});
        statusToast(test.message||'Test notification sent to this phone.');
      }catch(error){
        console.error('FORECASTRA subscription succeeded, but the automatic test push failed:',error);
        statusToast('Device registered, but the test push failed: '+(error?.message||'unknown push error')+'. Use Send test notification to retry.',true);
      }
    }
    return data;
  }
  async function toggleBrowserNotifications(){
    if(browserNotificationsEnabled()){
      try{
        const registration=await navigator.serviceWorker.getRegistration('./');
        const subscription=await registration?.pushManager?.getSubscription();
        await callHazardPush('unsubscribe',{deviceToken:pushDeviceToken()});
        if(subscription)await subscription.unsubscribe();
        state.pushServerSubscribed=false;
        localStorage.setItem('forecastraPushNotifications','disabled');
        localStorage.setItem('forecastraBrowserNotifications','disabled');
        updateBrowserNotificationControls();
        statusToast('Phone notifications disabled for this device.');
      }catch(error){statusToast(error?.message||'Could not disable phone notifications.',true);}
      return;
    }
    if(!window.isSecureContext||!('serviceWorker' in navigator)||!('PushManager' in window)||typeof window.Notification==='undefined'){
      statusToast('Web Push requires HTTPS and a browser with Service Worker and Push API support.',true);return;
    }
    if(/iPhone|iPad|iPod/i.test(navigator.userAgent)&&!navigator.standalone){
      statusToast('On iPhone or iPad, first use Share → Add to Home Screen, then open the installed FORECASTRA app and enable notifications.',true);return;
    }
    try{
      let permission=Notification.permission;
      if(permission==='default')permission=await Notification.requestPermission();
      if(permission!=='granted'){
        statusToast(permission==='denied'?'Notifications are blocked in browser settings.':'Notification permission was not granted.',true);
        updateBrowserNotificationControls();return;
      }
      const registration=await navigator.serviceWorker.register('./service-worker.js');
      await navigator.serviceWorker.ready;
      const config=await callHazardPush('config');
      if(!config.publicKey)throw new Error('The Web Push server key is not ready yet.');
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription){
        subscription=await registration.pushManager.subscribe({
          userVisibleOnly:true,
          applicationServerKey:pushBase64ToBytes(config.publicKey)
        });
      }
      await persistPushSubscription(subscription,pushPreferencesFromPage(),true);
    }catch(error){
      console.error('FORECASTRA phone push setup failed:',error);
      statusToast(error?.message||'Could not enable phone notifications.',true);
      updateBrowserNotificationControls();
    }
  }
  async function updatePushPreferences(){
    try{
      const registration=await navigator.serviceWorker.getRegistration('./');
      const subscription=await registration?.pushManager?.getSubscription();
      if(!subscription)throw new Error('Enable phone notifications on this device first.');
      await persistPushSubscription(subscription);
    }catch(error){statusToast(error?.message||'Could not update notification preferences.',true);}
  }
  async function sendPushTest(){
    const button=$('testPushNotification');if(button){button.disabled=true;button.textContent='Sending…';}
    try{
      const result=await callHazardPush('test',{deviceToken:pushDeviceToken()});
      statusToast(result.message||'The push service accepted the test. Check this device notification centre.');
      const status=$('browserNotificationStatus');if(status)status.textContent='TEST ACCEPTED BY PUSH SERVICE · Check this device notification centre. Display is controlled by browser and device settings.';
    }catch(error){
      const message=error?.message||'Test notification failed.';statusToast(message,true);
      const status=$('browserNotificationStatus');if(status)status.textContent='TEST FAILED · '+message+' · Re-enable this browser or check its notification permission.';
    }finally{if(button){button.disabled=false;button.textContent='Send test notification';}await refreshPushStatus();}
  }
  async function refreshPushStatus(){
    try{
      const result=await callHazardPush('status',{deviceToken:pushDeviceToken()});
      state.pushServerSubscribed=Boolean(result.subscribed);
      if(result.subscribed){
        try{
          localStorage.setItem('forecastraPushNotifications','enabled');
          localStorage.setItem('forecastraBrowserNotifications','enabled');
          localStorage.setItem('forecastraPushPreferences',JSON.stringify({radiusKm:Number(result.radiusKm||100),forecastWatches:result.forecastWatches!==false}));
        }catch{}
      }else{
        try{localStorage.setItem('forecastraPushNotifications','disabled');localStorage.setItem('forecastraBrowserNotifications','disabled');}catch{}
      }
      updateBrowserNotificationControls();
      const status=$('browserNotificationStatus');
      if(status&&result.subscribed){
        status.textContent='CONNECTED · '+(result.locationName||state.location.name)+' · '+Number(result.radiusKm||100)+' km radius · Background scanner checks every 10 minutes. A push is sent only when a matching alert/watch is found.';
      }else if(status){
        status.textContent='NOT REGISTERED · This browser has no active server subscription. Tap Enable + test to register it.';
      }
    }catch(error){
      state.pushServerSubscribed=undefined;
      const status=$('browserNotificationStatus');
      if(status)status.textContent='CONNECTION CHECK FAILED · '+(error?.message||'service error');
      updateBrowserNotificationControls();
    }
  }
  function notifyNewOfficialAlerts(){
    if(browserNotificationsEnabled())return;
    const meta=state.indiaWarningMeta||{};
    if(!meta.ok||meta.stale)return;
    const active=(state.officialAlerts||[]).filter(item=>item.status==='active');
    const idOf=item=>String(item.source_identifier||item.source_id||[item.source_sender,item.issued_at,item.headline].join('|'));
    const ids=active.map(idOf),key='forecastraSeenOfficialAlertIds';
    let seen;try{seen=JSON.parse(localStorage.getItem(key)||'null');}catch{seen=null;}
    if(!Array.isArray(seen)){try{localStorage.setItem(key,JSON.stringify(ids.slice(-250)));}catch{}return;}
    const fresh=active.filter(item=>!seen.includes(idOf(item)));
    try{localStorage.setItem(key,JSON.stringify([...seen,...ids].slice(-250)));}catch{}
    if(!fresh.length||typeof window.Notification==='undefined'||Notification.permission!=='granted')return;
    fresh.slice(0,3).forEach(item=>{
      const title=item.event_name||item.hazard_type||'Official hazard warning';
      const body=[item.original_message||item.headline,item.affected_area].filter(Boolean).join(' · ').slice(0,240);
      try{new Notification('FORECASTRA · '+title,{body,tag:'forecastra-'+idOf(item)});}catch(error){console.warn('Browser notification could not be shown:',error);}
    });
  }

  async function refreshTamilNaduOfficialWarnings(force=false) {
    if(!state.supabase)return {ok:false,error:'Supabase is not configured.'};
    const last=state.tamilWarningMeta?.checkedAt?Date.parse(state.tamilWarningMeta.checkedAt):0;
    if(!force&&last&&Date.now()-last<5*60*1000)return state.tamilWarningMeta;
    try{
      const result=await state.supabase.functions.invoke('forecastra-sachet-feed',{body:{}});
      if(result.error)throw result.error;
      if(result.data?.error)throw new Error(result.data.error);
      state.tamilWarningMeta={...(result.data||{}),ok:true,checkedAt:result.data?.fetchedAt||new Date().toISOString()};
    }catch(error){
      state.tamilWarningMeta={ok:false,error:error?.message||'Tamil Nadu SACHET feed request failed',checkedAt:new Date().toISOString()};
    }
    return state.tamilWarningMeta;
  }
  async function loadOfficialWarningsForNotifications() {
    if (!state.supabase) return;
    await Promise.all([refreshIndiaOfficialWarnings(false),refreshTamilNaduOfficialWarnings(false)]);
    try {
      let {data,error} = await state.supabase.from('official_alerts')
        .select('source_agency,hazard_type,severity,headline,description,affected_area,issued_at,expires_at,alert_status,cap_status,cap_msg_type,source_url,original_message,original_description,original_instruction,original_note,source_sender,source_language,event_name,urgency,certainty,source_identifier,onset_at,source_sent_at')
        .eq('source_agency','NDMA SACHET')
        .order('issued_at',{ascending:false}).limit(200);
      if(error){
        const fallback=await state.supabase.from('official_alerts')
          .select('source_agency,hazard_type,severity,headline,affected_area,issued_at,expires_at,alert_status,cap_status,cap_msg_type,source_url,original_message')
          .eq('source_agency','NDMA SACHET').order('issued_at',{ascending:false}).limit(10);
        data=fallback.data; error=fallback.error;
      }
      if (error) throw error;
      state.officialAlerts=(data||[]).map(item=>({...item,status:classifyOfficialCapRecord(item)}));
      computeMetrics();
      notifyNewOfficialAlerts();
      const meta=state.indiaWarningMeta||{};
      const tamil=state.tamilWarningMeta||{};
      state.officialAlertFeedStatus=(meta.ok?'All-India SACHET feed checked · '+(meta.recordsUpserted??0)+' records processed'+(meta.stale?' · cached feed is stale':''):'All-India SACHET feed not verified')+' · '+(tamil.ok?'Tamil Nadu SACHET feed checked':'Tamil Nadu SACHET feed not verified')+'.';
    } catch(error) {
      state.officialAlertFeedStatus='Could not refresh official warning records: '+error.message;
    }
    refreshOfficialWarningNotice();
    if (['Notification','Disaster Monitoring','Weather','Overview'].includes(state.page)) renderPage();
  }

  function officialHazardMessagesMarkup() {
    const items=state.officialAlerts||[];
    const time=value=>value?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'Not supplied';
    if(!items.length)return '<div class="coverage">No saved CAP messages are available. This does not mean no official warning exists. Check the issuing authority directly.</div>';
    return items.map(item=>{
      const status=item.status==='active'?'ACTIVE · EXPIRY VERIFIED':item.status==='expired'?'EXPIRED · HISTORICAL':item.status==='cancelled'?'CANCELLED BY ISSUER':'VALIDITY UNKNOWN';
      const message=item.original_message||item.headline||'Original warning text unavailable';
      const link=item.source_url&&/^https:\/\/sachet\.ndma\.gov\.in\//.test(item.source_url)?item.source_url:'https://sachet.ndma.gov.in/';
      const authority=officialAuthorityPortal(item);
      return '<article class="content-card official-alert-card"><span class="status-pill '+(item.status==='active'?'good':'warn')+'">'+status+'</span><div class="eyebrow" style="margin-top:10px">ORIGINAL ISSUER MESSAGE · VERBATIM</div><p class="official-original-copy">'+escapeHTML(message)+'</p><div class="coverage"><div class="list-row"><span>ISSUING AGENCY</span><strong>'+escapeHTML(item.source_sender||item.source_agency||'Not supplied')+'</strong></div><div class="list-row"><span>AREA</span><strong>'+escapeHTML(item.affected_area||'Not supplied')+'</strong></div><div class="list-row"><span>SEVERITY · URGENCY · CERTAINTY</span><strong>'+escapeHTML([item.severity,item.urgency,item.certainty].filter(Boolean).join(' · ')||'Not supplied')+'</strong></div><div class="list-row"><span>ISSUED</span><strong>'+escapeHTML(time(item.source_sent_at||item.issued_at))+'</strong></div><div class="list-row"><span>EXPIRES</span><strong>'+escapeHTML(time(item.expires_at))+'</strong></div></div><div class="official-warning-links"><a href="'+escapeHTML(link)+'" target="_blank" rel="noopener noreferrer">Original CAP bulletin · NDMA SACHET ↗</a>'+(authority?' · <a href="'+escapeHTML(authority.url)+'" target="_blank" rel="noopener noreferrer">Issuing authority portal · '+escapeHTML(authority.name)+' ↗</a>':'')+'</div></article>';
    }).join('');
  }

  function officialAuthorityPortal(item){
    const issuer=String(item?.source_sender||'').toLowerCase();
    const context=[item?.hazard_type,item?.event_name,item?.original_message,item?.headline].filter(Boolean).join(' ').toLowerCase();
    if(/\b(imd|india meteorological department|meteorological department)\b/.test(issuer)) return {name:'India Meteorological Department (IMD)',url:'https://mausam.imd.gov.in/'};
    if(/\b(cwc|central water commission)\b/.test(issuer)) return {name:'Central Water Commission (CWC)',url:'https://ffs.india-water.gov.in/'};
    if(/\b(incois|indian national centre for ocean information services)\b/.test(issuer)||/tsunami|storm surge|high wave/.test(context)) return {name:'INCOIS Tsunami / Ocean Warning Centre',url:'https://tsunami.incois.gov.in/TEWS/'};
    if(/\b(fsi|forest survey of india)\b/.test(issuer)||/forest fire/.test(context)) return {name:'Forest Survey of India (FSI)',url:'https://fsi.nic.in/'};
    if(/\b(dgre|defence geoinformatics research establishment)\b/.test(issuer)) return null;
    if(/\b(tnsdma|tamil nadu state disaster management authority)\b/.test(issuer)) return {name:'Tamil Nadu State Disaster Management Authority',url:'https://tnsdma.tn.gov.in/'};
    if(/\b(ncs|national center for seismology|national centre for seismology)\b/.test(issuer)) return {name:'National Center for Seismology',url:'https://seismo.gov.in/'};
    if(/andhra.?pradesh.*sdma/.test(issuer)) return {name:'Andhra Pradesh State Disaster Management Authority',url:'https://apsdma.ap.gov.in/'};
    if(/punjab.*sdma/.test(issuer)) return {name:'Punjab Disaster Management Authority',url:'https://revenue.punjab.gov.in/?q=disaster-management-plans'};
    if(/jammu.*kashmir.*sdma/.test(issuer)) return {name:'Jammu and Kashmir State Disaster Management Authority',url:'https://www.jksdma.org/'};
    if(/puducherry.*sdma/.test(issuer)) return {name:'Puducherry Disaster Management',url:'https://puducherry-dt.gov.in/disaster-management/'};
    if(/haryana.*sdma/.test(issuer)) return {name:'Haryana Disaster Management Authority',url:'https://hdma.gov.in/'};
    if(/uttarakhand.*sdma/.test(issuer)) return {name:'Uttarakhand State Disaster Management Authority',url:'https://usdma.uk.gov.in/'};
    if(/ladakh.*sdma/.test(issuer)) return {name:'Ladakh Disaster Management Authority',url:'https://ldma.ladakh.gov.in/'};
    if(/kerala.*sdma/.test(issuer)) return {name:'Kerala State Disaster Management Authority',url:'https://sdma.kerala.gov.in/'};
    if(/himachal.*sdma/.test(issuer)) return {name:'Himachal Pradesh State Disaster Management Authority',url:'https://hpsdma.nic.in/'};
    if(/bihar.*sdma/.test(issuer)) return {name:'Bihar Disaster Management Department',url:'https://state.bihar.gov.in/disastermgmt/'};
    if(/tamil.?nadu.*sdma/.test(issuer)) return {name:'Tamil Nadu Disaster Management / Revenue Administration',url:'https://www.cra.tn.gov.in/disaster.php'};
    return null;
  }

  function officialForecastWarningsMarkup(){
    const active=(state.officialAlerts||[]).filter(item=>item.status==='active');
    const parts=String(state.location.name||'').split(',').map(value=>value.trim()).filter(Boolean);
    const place=parts[0]||state.location.name||'selected location';
    const region=parts.slice(1).filter(value=>!/^india$/i.test(value)).join(' ');
    const matches=item=>{
      const area=[item.affected_area,item.original_message,item.original_description,item.original_instruction].filter(Boolean).join(' ').toLowerCase();
      const city=place.toLowerCase(),stateName=region.toLowerCase();
      const nationwide=/all india|nationwide|pan india/.test(area)||area.trim()==='india';
      return nationwide||(city.length>=4&&area.includes(city))||(stateName.length>=4&&area.includes(stateName));
    };
    const relevant=active.filter(matches).slice(0,8);
    const links='<a href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">NDMA SACHET ↗</a> · <a href="https://mausam.imd.gov.in/" target="_blank" rel="noopener noreferrer">IMD ↗</a> · <a href="https://ffs.india-water.gov.in/" target="_blank" rel="noopener noreferrer">CWC Flood Forecasts ↗</a> · <a href="https://tsunami.incois.gov.in/TEWS/" target="_blank" rel="noopener noreferrer">INCOIS ↗</a>';
    if(!relevant.length){
      const checked=state.indiaWarningMeta?.ok?'The latest retrieved NDMA SACHET feed contains no active bulletin matched to '+place+'. This is not an all-clear.':'The official NDMA SACHET feed has not been verified in this session. No safety conclusion can be drawn.';
      return '<section class="forecast-official-section"><div class="forecast-official-heading"><span>OFFICIAL GOVERNMENT BULLETINS</span><a href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">Open NDMA SACHET ↗</a></div><p class="forecast-official-empty">'+escapeHTML(checked)+'</p><div class="official-warning-links">'+links+'</div></section>';
    }
    const cards=relevant.map(item=>{
      const message=item.original_message||item.headline||'Original issuer message not supplied';
      const capLink=item.source_url&&/^https:\/\/sachet\.ndma\.gov\.in\//.test(item.source_url)?item.source_url:'https://sachet.ndma.gov.in/';
      const authority=officialAuthorityPortal(item);
      const time=value=>value?new Intl.DateTimeFormat(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}).format(new Date(value)):'Not supplied';
      const issuer=item.source_sender||item.source_agency||'NDMA SACHET';
      return '<article class="forecast-official-card"><div class="forecast-official-meta"><strong>'+escapeHTML(item.hazard_type||item.event_name||'Official warning')+'</strong><span>ACTIVE · EXPIRY VERIFIED · '+escapeHTML(item.severity||'Severity not specified')+'</span></div><p class="forecast-official-message">'+escapeHTML(message)+'</p>'+(item.original_description?'<p>'+escapeHTML(item.original_description)+'</p>':'')+(item.original_instruction?'<p class="forecast-official-instruction"><strong>ISSUER INSTRUCTION:</strong> '+escapeHTML(item.original_instruction)+'</p>':'')+'<div class="forecast-official-details"><span>Issuing agency: '+escapeHTML(issuer)+'</span><span>Area: '+escapeHTML(item.affected_area||'Not specified')+'</span><span>Issued: '+escapeHTML(time(item.source_sent_at||item.issued_at))+'</span><span>Expires: '+escapeHTML(time(item.expires_at))+'</span></div><div class="official-warning-links"><a href="'+escapeHTML(capLink)+'" target="_blank" rel="noopener noreferrer">Original CAP bulletin · NDMA SACHET ↗</a>'+(authority?' · <a href="'+escapeHTML(authority.url)+'" target="_blank" rel="noopener noreferrer">Issuing authority portal · '+escapeHTML(authority.name)+' ↗</a>':'')+'</div></article>';
    }).join('');
    return '<section class="forecast-official-section"><div class="forecast-official-heading"><span>OFFICIAL WARNINGS · MATCHED TO '+escapeHTML(place.toUpperCase())+'</span><a href="https://sachet.ndma.gov.in/" target="_blank" rel="noopener noreferrer">All India SACHET ↗</a></div>'+cards+'</section>';
  }

  const DISMISSED_NOTIFICATION_KEY='forecastraDismissedOfficialNotifications';
  function notificationRecordKey(item){
    return String(item?.id||item?.cap_identifier||item?.source_url||[item?.source_sent_at||item?.issued_at||'',item?.source_sender||item?.source_agency||'',item?.original_message||item?.headline||''].join('|'));
  }
  function dismissedNotificationKeys(){
    try{const value=JSON.parse(localStorage.getItem(DISMISSED_NOTIFICATION_KEY)||'[]');return new Set(Array.isArray(value)?value:[]);}catch{return new Set();}
  }
  function clearDisplayedOfficialNotifications(){
    const keys=dismissedNotificationKeys();
    const visible=(state.officialAlerts||[]).filter(item=>!keys.has(notificationRecordKey(item)));
    visible.forEach(item=>keys.add(notificationRecordKey(item)));
    try{localStorage.setItem(DISMISSED_NOTIFICATION_KEY,JSON.stringify([...keys].slice(-1000)));}
    catch(error){statusToast('Could not save the cleared-notification list in this browser.',true);return;}
    state.notifications=[];
    renderPage();
    statusToast('Cleared '+visible.length+' displayed official record(s) in FORECASTRA. New records may appear after the next feed refresh.');
  }
  function notificationsPage() {
    const dismissed=dismissedNotificationKeys();
    const official=(state.officialAlerts||[]).filter(item=>!dismissed.has(notificationRecordKey(item)));
    const timeLabel=value=>value?new Date(value).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Time not supplied';
    const tone=value=>{const level=String(value||'').toLowerCase();return /extreme|severe|red|very high/.test(level)?'red':/moderate|orange|medium|high/.test(level)?'orange':/minor|low|green/.test(level)?'green':'unknown';};
    const cards=official.length?official.slice(0,35).map(item=>{
      const message=item.original_message||item.headline||item.description||'The issuing authority did not supply a message.';
      const url=item.source_url&&/^https:\/\/sachet\.ndma\.gov\.in\//.test(item.source_url)?item.source_url:'https://sachet.ndma.gov.in/';
      return '<article class="disaster-official-card"><div class="disaster-card-top"><strong>'+escapeHTML(item.event_name||item.hazard_type||'Official bulletin')+'</strong><span class="disaster-severity-badge tone-'+tone(item.severity)+'">'+escapeHTML(item.severity||item.status||'Level not supplied')+'</span></div>'+
        '<p>'+escapeHTML(message)+'</p><div class="disaster-card-meta"><span>'+escapeHTML(item.affected_area||'Area not supplied')+'</span><span>'+escapeHTML(timeLabel(item.source_sent_at||item.issued_at))+' IST</span><span>'+escapeHTML(item.source_sender||item.source_agency||'Issuing authority')+'</span></div>'+
        '<a class="text-link" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">Original bulletin ↗</a></article>';
    }).join(''):'<div class="info-strip">No active official bulletin is currently stored. Check the latest SACHET or issuing-agency update.</div>';
    const active=official.filter(item=>item.status==='active').length;
    const preferences=(()=>{try{return JSON.parse(localStorage.getItem('forecastraPushPreferences')||'{}');}catch{return {};}})();
    const radiusOptions=[25,50,100,250,500].map(value=>'<option value="'+value+'" '+(Number(preferences.radiusKm||100)===value?'selected':'')+'>'+value+' km</option>').join('');
    const forecastOn=preferences.forecastWatches!==false;
    const phonePanel=panel('PHONE NOTIFICATIONS','Register this browser once to receive matching nearby alerts','<div class="content-card"><div class="report-actions"><button class="primary-btn" id="toggleBrowserNotifications">Enable + test this phone</button><button class="secondary-btn" id="testPushNotification" disabled>Send test notification</button></div>'+
      '<p class="metric-foot" id="browserNotificationStatus" role="status" aria-live="polite">Checking this browser’s registration…</p>'+
      '<div class="form-grid" style="margin-top:12px"><div class="field"><label for="pushRadius">ALERT RADIUS</label><select id="pushRadius">'+radiusOptions+'</select></div><div class="field"><label for="pushForecastWatches">LOCAL FORECAST WATCHES</label><select id="pushForecastWatches"><option value="on" '+(forecastOn?'selected':'')+'>On · rainfall and wind watches</option><option value="off" '+(!forecastOn?'selected':'')+'>Off · source alerts only</option></select></div></div>'+
      '<div class="report-actions" style="margin-top:12px"><button class="secondary-btn" id="savePushPreferences" disabled>Save preferences</button><button class="secondary-btn" id="refreshPushStatus">Check connection</button></div>'+
      '<p class="metric-foot">Location: '+escapeHTML(state.location.name)+' · '+Number(state.location.lat).toFixed(3)+', '+Number(state.location.lon).toFixed(3)+'. The service checks every 10 minutes and sends a push only when an event matches this location, radius and selected hazard types.</p></div>');
    const officialPanel=panel('OFFICIAL ALERTS',active+' active · '+(state.officialAlertFeedStatus||'Feed status has not been checked yet.'),'<div class="report-actions"><button class="secondary-btn" id="refreshIndiaWarnings">↻ Refresh official alerts</button></div>'+cards+'<p class="metric-foot">Clearing this page hides items in this browser. It does not remove the source bulletin.</p>');
    return pageHeading('Notifications','Phone connection and official nearby hazard alerts','<button class="secondary-btn" id="clearAllNotifications">Clear displayed alerts</button>')+'<div class="notifications-layout"><div class="notifications-settings">'+phonePanel+'</div><div class="notifications-alerts">'+officialPanel+'</div></div>';
  }
    function renderSecondaryProvider(targetId, stateText, values = null, error = false) {
    const target = $(targetId); if (!target) return;
    if (error) { target.innerHTML = `<span class="overview-provider-error">${escapeHTML(stateText)}</span>`; return; }
    if (!values) { target.textContent = stateText; return; }
    target.innerHTML = `<div class="overview-provider-reading"><strong>${escapeHTML(values.temperature)}</strong><span>°C</span><em>${escapeHTML(values.condition)}</em></div><div class="overview-provider-meta"><span>Humidity ${escapeHTML(values.humidity)}%</span><span>Wind ${escapeHTML(values.wind)} km/h</span><span>Observed: ${escapeHTML(values.observedAt || 'time not supplied')}</span><span>Provider location: ${escapeHTML(values.location || 'not supplied')}</span></div>`;
  }
  async function refreshAdditionalWeatherProviders() {
    const weatherApiTarget = $('forecastProviderWeatherApi');
    const openWeatherTarget = $('forecastProviderOpenWeather');
    const button = $('refreshWeatherProviders') || $('refreshProviders');
    if (!weatherApiTarget && !openWeatherTarget && !button) return;
    if (button) { button.disabled = true; button.textContent = 'Checking…'; }
    renderSecondaryProvider('forecastProviderWeatherApi','Checking WeatherAPI.com…');
    renderSecondaryProvider('forecastProviderOpenWeather','Checking OpenWeather…');
    try {
      if (!state.supabase?.functions?.invoke) {
        throw new Error('Supabase is not connected. Provider checks require the configured Supabase project.');
      }
      const { data, error } = await state.supabase.functions.invoke('forecastra-weather-sources', {
        body: { lat: Number(state.location.lat), lon: Number(state.location.lon) }
      });
      if (error) {
        let detail = '';
        try {
          const response = error.context;
          if (response && typeof response.clone === 'function') {
            const payload = await response.clone().json();
            detail = payload?.error || payload?.message || '';
          }
        } catch (_) {}
        throw new Error(detail || error.message || 'Weather provider Edge Function request failed.');
      }
      if (data?.error) throw new Error(data.error);
      state.weatherSources = data;
      state.weatherSourcesFetchedAt = data.retrievedAt || new Date().toISOString();
      state.weatherSourcesError = null;
      state.config.weatherApi2Configured = Boolean(data.weatherapi?.configured);
      state.config.weatherApi3Configured = Boolean(data.openweather?.configured);

      const weatherApi = data.weatherapi || {};
      if (weatherApi.temperature !== null && weatherApi.temperature !== undefined && !weatherApi.error) {
        renderSecondaryProvider('forecastProviderWeatherApi','', {
          temperature: num(weatherApi.temperature,1),
          condition: weatherApi.condition || 'Condition unavailable',
          humidity: num(weatherApi.humidity,0),
          wind: num(weatherApi.windKph,1),
          observedAt: weatherApi.observedAt || null,
          location: weatherApi.location || null
        });
      } else {
        renderSecondaryProvider('forecastProviderWeatherApi',
          weatherApi.error || 'WeatherAPI.com is not configured in Supabase Edge Function secrets.', null, true);
      }

      const openWeather = data.openweather || {};
      if (openWeather.temperature !== null && openWeather.temperature !== undefined && !openWeather.error) {
        renderSecondaryProvider('forecastProviderOpenWeather','', {
          temperature: num(openWeather.temperature,1),
          condition: openWeather.condition || 'Condition unavailable',
          humidity: num(openWeather.humidity,0),
          wind: num(openWeather.windKph,1),
          observedAt: openWeather.observedAt || null,
          location: openWeather.location || null
        });
      } else {
        renderSecondaryProvider('forecastProviderOpenWeather',
          openWeather.error || 'OpenWeather is not configured in Supabase Edge Function secrets.', null, true);
      }
    } catch (error) {
      state.weatherSourcesError = error?.message || 'Weather provider request failed.';
      renderSecondaryProvider('forecastProviderWeatherApi',state.weatherSourcesError,null,true);
      renderSecondaryProvider('forecastProviderOpenWeather',state.weatherSourcesError,null,true);
    } finally {
      const currentButton = $('refreshWeatherProviders') || $('refreshProviders');
      if (currentButton) {
        currentButton.disabled = false;
        currentButton.textContent = '↻ Test providers';
      }
    }
  }

  function providerServiceStatus(provider) {
    if (!provider) return 'Not tested this session';
    if (!provider.configured) return 'Secret not configured';
    return provider.error ? 'Configured · latest request failed' : 'Connected this session';
  }

  function apiManagementPage() {
    const supabaseReady = Boolean(state.config.supabaseUrl && state.config.supabaseAnonKey);
    const services = [
      {name:'GitHub Pages',kind:'Static website hosting',status:'Repository target',detail:'The repository contains the static site. A successful publication must be confirmed separately in GitHub Actions.',symbol:'⌘'},
      {name:'Supabase',kind:'Authentication · Edge Functions · saved data',status:supabaseReady?'Configured':'Needs setup',detail:supabaseReady?'Project URL and publishable key are configured in the public client settings.':'Set the Supabase project URL and publishable key in docs/config.js.',symbol:'▦'},
      {name:'Groq AI',kind:state.config.groqModel || 'openai/gpt-oss-120b',status:'Test on request',detail:'The secure AI function attempts Groq first. Provider health is known only after an actual request succeeds.',symbol:'✳'},
      {name:'Open-Meteo',kind:'Forecast · Geocoding · Elevation',status:state.weatherFetchedAt?'Fetched this session':'Public endpoint · not tested',detail:'Weather values are forecast-grid output for the selected coordinate, not a station measurement.',symbol:'◉'},
      {name:'Forecast archive',kind:'48-hour hourly forecast vintages · Supabase',status:state.forecastArchive?'Fetched this session':'Configured',detail:'Server-side archive keeps each six-hour forecast issue separately. Chennai city and the co-located airport reference point are both archived automatically.',symbol:'◷'},
      {name:'NOAA GHCNh',kind:'Fixed-station hourly observations · Chennai VOMM',status:'Configured · scheduled',detail:'A daily server-side collector retains station source and quality flags. Only source-specific quality-approved values can enter weather verification; the archive is delayed and is not an emergency feed.',symbol:'⌁'},
      {name:'WeatherAPI.com',kind:'Optional current-condition cross-check',status:providerServiceStatus(state.weatherSources?.weatherapi),detail:'WEATHERAPI_KEY is read only by the Supabase weather-sources function. Its current-condition estimate is kept separate from Open-Meteo and from NOAA station observations.',symbol:'☁'},
      {name:'OpenWeather',kind:'Optional current-condition cross-check',status:providerServiceStatus(state.weatherSources?.openweather),detail:'OPENWEATHER_API_KEY is read only by the Supabase weather-sources function. Its current-condition estimate is kept separate from Open-Meteo and from NOAA station observations.',symbol:'◉'},
      {name:'RainViewer',kind:'Radar tile overlay',status:'Optional',detail:'Public radar tiles. Availability can vary by provider.',symbol:'⌁'},
      {name:'Cesium ion',kind:'Globe assets · Terrain',status:state.config.cesiumToken?'Configured':'Optional',detail:state.config.cesiumToken?'A browser-visible token is configured; restrict it to this site.':'The globe can use its available fallback without a Cesium token.',symbol:'◎'}
    ];
    const configuredCount=services.filter(s=>['Configured','Fetched this session','Connected this session'].includes(s.status)).length;
    const cards=services.map(service=>`
      <article class="api-service-card"><div class="api-service-icon" aria-hidden="true">${service.symbol}</div>
        <div class="api-service-main"><div class="api-service-top"><h3>${service.name}</h3><span class="status-pill">${service.status}</span></div>
        <div class="api-service-kind">${service.kind}</div><p>${service.detail}</p></div></article>`).join('');
    return `
      <div class="api-page">
        <div class="api-page-heading"><div><div class="api-overline">PLATFORM CONFIGURATION / CONNECTIVITY</div><h1>API Management</h1><p>GitHub-hosted interface with secure Supabase Edge Functions for AI and weather providers.</p></div>
          <div class="api-heading-actions"><button class="secondary-btn" id="refreshWeatherProviders">↻ &nbsp;Test weather providers</button><button class="secondary-btn" id="refreshHealth">↻ &nbsp;Refresh status</button></div></div>
        <section class="api-summary"><div class="api-summary-copy"><span class="api-summary-label">INTEGRATION OVERVIEW</span><strong>${configuredCount}<small> / ${services.length}</small></strong><span>services configured or available</span></div>
          <div class="api-summary-note"><span class="api-summary-dot"></span><span>Private provider credentials stay in Supabase Edge Function secrets.</span></div></section>
        <div class="api-section-head"><div><h2>SERVICE CONFIGURATION</h2><p>Cloudflare is not part of this deployment.</p></div><span class="api-section-meta">SERVICE DIRECTORY</span></div>
        <div class="api-service-grid">${cards}</div>
        <section class="api-diagnostics"><div class="api-diagnostics-head"><div><h2>CONNECTION DIAGNOSTICS</h2><p>Check the Supabase project connection.</p></div><span class="api-diagnostics-mark">READ-ONLY TEST</span></div>
          <div class="api-endpoint"><span>SUPABASE PROJECT</span><code>${supabaseReady?'Configured':'Not configured'}</code></div>
          <div class="api-endpoint"><span>AI FUNCTION</span><code>forecastra-ai</code></div>
          <div class="api-endpoint"><span>FORECAST ARCHIVE</span><code>forecastra-forecast-archive · 48 future hourly points · city + airport schedules</code></div>
          <div class="api-endpoint"><span>NOAA STATION ARCHIVE</span><code>forecastra-noaa-ghcnh-station · Chennai VOMM · daily ingestion</code></div>
          <div class="api-endpoint"><span>AI MODEL</span><code>${state.config.groqModel || 'openai/gpt-oss-120b'}</code></div>
          <div class="api-diagnostic-actions"><button class="secondary-btn" id="testGroqModels">AI connection information</button></div>
          <div id="healthResult" class="api-health-result" aria-live="polite">Refresh status to inspect Supabase configuration.</div>
        </section>
        <div class="api-security-note"><strong>Security note</strong><span>Never put Groq keys, Supabase secret keys or service-role keys in public JavaScript. Store Groq credentials as Supabase Edge Function secrets.</span></div>
      </div>`;
  }
  function settingsPage() {
    return `${pageHeading('Settings','Configure display preferences and workspace behaviour')}
      <div class="two-col"><div class="content-card"><h3>GENERAL PREFERENCES</h3>
        <div class="toggle-row"><div class="toggle-copy"><strong>Light appearance</strong><span>Switch the interface to a light theme</span></div><label class="switch"><input id="lightSetting" type="checkbox" ${document.body.classList.contains('light')?'checked':''}><span></span></label></div>
        <div class="toggle-row"><div class="toggle-copy"><strong>Speak AI replies automatically</strong><span>Used during voice conversation mode</span></div><label class="switch"><input id="autoSpeakSetting" type="checkbox" ${state.settings.autoSpeak?'checked':''}><span></span></label></div>
        <div class="toggle-row"><div class="toggle-copy"><strong>Enable voice features</strong><span>Use browser speech recognition and speech synthesis</span></div><label class="switch"><input id="voiceSetting" type="checkbox" ${state.settings.voice?'checked':''}><span></span></label></div>
        <div class="report-actions" style="margin-top:16px"><button class="primary-btn" id="saveSettings">Save preferences</button></div>
      </div><div class="content-card"><h3>PUBLIC DATA & DATABASE</h3>
        <p>FORECASTRA is running in public mode. No account or login is required. Public environmental datasets are read from Supabase with read-only browser permissions; trusted ingestion runs separately on the backend.</p>
        <div class="list-row"><span>Database</span><strong>${state.supabase?'Connected':'Not connected'}</strong></div>
        <div class="list-row"><span>Public flood observations</span><strong>Read-only</strong></div>
        <div class="list-row"><span>Research AI</span><strong>Public access · rate limited</strong></div>
        <div class="list-row"><span>Official warnings</span><strong>Source-linked</strong></div>
      </div><div class="content-card"><h3>WORKSPACE INFORMATION</h3><div class="list-row"><span>Application</span><strong>FORECASTRA 2.0</strong></div><div class="list-row"><span>Project</span><strong>Quantum Minds</strong></div><div class="list-row"><span>Default location</span><strong>Chennai, India</strong></div><div class="list-row"><span>Map engine</span><strong>CesiumJS</strong></div><div class="list-row"><span>Weather source</span><strong>Open-Meteo</strong></div><div class="list-row"><span>AI provider</span><strong>${state.config.groqConfigured?'Groq':'Not configured'}</strong></div></div></div>`;
  }
  function coastalSafetyNotice() { return "<section class=\"content-card warning-strip coastal-safety-notice\" role=\"note\" aria-label=\"Important coastal safety limitation\"><div class=\"eyebrow\">COASTAL SAFETY · IMPORTANT</div><h3>FORECASTRA IS NOT AN OFFICIAL WARNING SERVICE</h3><p><strong>A missing, delayed, stale or unverified feed is not evidence that a tsunami is absent or that the coast is safe.</strong> Modelled waves, tides, currents and earthquake data must never be used to decide whether to evacuate, remain in place, enter the sea or navigate.</p><ul><li>For tsunami status and technical bulletins, check <a class=\"text-link\" href=\"https://tsunami.incois.gov.in/TEWS/\" target=\"_blank\" rel=\"noopener noreferrer\">INCOIS Tsunami Early Warning Centre ↗</a>.</li><li>For official public alerts, check <a class=\"text-link\" href=\"https://sachet.ndma.gov.in/\" target=\"_blank\" rel=\"noopener noreferrer\">NDMA SACHET ↗</a> and local administration / disaster-management authorities.</li><li>If an official evacuation or protective instruction is issued, follow it immediately. Do not wait for FORECASTRA to refresh or agree.</li></ul><p class=\"data-note\">FORECASTRA provides environmental information for learning and situational awareness only. It does not issue, verify, replace or cancel emergency instructions.</p></section>"; }
  const THERMAL_WMS_URL = 'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi';
  const THERMAL_PRODUCTS = {
    MODIS_Terra_Land_Surface_Temp_Day: {
      title:'Land-surface temperature', periodLabel:'Daily · daytime', satellite:'Terra / MODIS',
      resolution:'1 km gridded product', unit:'Kelvin (K)', science:'Land surface',
      legendFile:'MODIS_Land_Surface_Temp_H.png', sensor:'MOD11A1 · Version 6.1',
      description:'Daytime land-surface temperature from the Terra MODIS daily gridded product. The value represents the radiometric temperature of the land surface in clear-sky retrievals. It is not 2-metre air temperature and does not measure the ocean.',
      interpretation:'A daily gridded land-surface temperature product. Cloudy, water, invalid and unobserved pixels may be blank.'
    },
    MODIS_Terra_Land_Surface_Temp_Night: {
      title:'Land-surface temperature', periodLabel:'Daily · nighttime', satellite:'Terra / MODIS',
      resolution:'1 km gridded product', unit:'Kelvin (K)', science:'Land surface',
      legendFile:'MODIS_Land_Surface_Temp_H.png', sensor:'MOD11A1 · Version 6.1',
      description:'Nighttime land-surface temperature from the Terra MODIS daily gridded product, reported in kelvin. This is surface temperature, not air temperature.',
      interpretation:'A daily gridded nighttime land-surface temperature product. Cloudy, water, invalid and unobserved pixels may be blank.'
    },
    MODIS_Aqua_Land_Surface_Temp_Day: {
      title:'Land-surface temperature', periodLabel:'Daily · daytime', satellite:'Aqua / MODIS',
      resolution:'1 km gridded product', unit:'Kelvin (K)', science:'Land surface',
      legendFile:'MODIS_Land_Surface_Temp_H.png', sensor:'MYD11A1 · Version 6.1',
      description:'Daytime land-surface temperature from the Aqua MODIS daily gridded product. The value represents the radiometric temperature of the land surface in clear-sky retrievals. It is not 2-metre air temperature and does not measure the ocean.',
      interpretation:'A daily gridded land-surface temperature product. Cloudy, water, invalid and unobserved pixels may be blank.'
    },
    MODIS_Aqua_Land_Surface_Temp_Night: {
      title:'Land-surface temperature', periodLabel:'Daily · nighttime', satellite:'Aqua / MODIS',
      resolution:'1 km gridded product', unit:'Kelvin (K)', science:'Land surface',
      legendFile:'MODIS_Land_Surface_Temp_H.png', sensor:'MYD11A1 · Version 6.1',
      description:'Nighttime land-surface temperature from the Aqua MODIS daily gridded product, reported in kelvin. This is surface temperature, not air temperature.',
      interpretation:'A daily gridded nighttime land-surface temperature product. Cloudy, water, invalid and unobserved pixels may be blank.'
    },
    MODIS_Terra_Cloud_Top_Temp_Day: {
      title:'Cloud-top temperature', periodLabel:'Daily swath · daytime', satellite:'Terra / MODIS',
      resolution:'5 km sensor · 2 km browse image', unit:'Kelvin (K)', science:'Atmosphere',
      legendFile:'MODIS_Cloud_Top_Temp_H.png', sensor:'MOD06_L2 · Version 6.1',
      description:'Atmospheric temperature at detected cloud tops, shown in kelvin. This is not land temperature, ocean temperature or a direct rainfall measurement.',
      interpretation:'A swath-based atmospheric product. It can have gaps where the satellite did not observe or where a valid cloud-top retrieval was unavailable.'
    },
    MODIS_Aqua_Cloud_Top_Temp_Day: {
      title:'Cloud-top temperature', periodLabel:'Daily swath · daytime', satellite:'Aqua / MODIS',
      resolution:'5 km sensor · 2 km browse image', unit:'Kelvin (K)', science:'Atmosphere',
      legendFile:'MODIS_Cloud_Top_Temp_H.png', sensor:'MYD06_L2 · Version 6.1',
      description:'Atmospheric temperature at detected cloud tops, shown in kelvin. This is not land temperature, ocean temperature or a direct rainfall measurement.',
      interpretation:'A swath-based atmospheric product. It can have gaps where the satellite did not observe or where a valid cloud-top retrieval was unavailable.'
    },
    MODIS_Terra_Cloud_Top_Temp_Night: {
      title:'Cloud-top temperature', periodLabel:'Daily swath · nighttime', satellite:'Terra / MODIS',
      resolution:'5 km sensor · 2 km browse image', unit:'Kelvin (K)', science:'Atmosphere',
      legendFile:'MODIS_Cloud_Top_Temp_H.png', sensor:'MOD06_L2 · Version 6.1',
      description:'Atmospheric temperature at detected cloud tops during the night overpass, shown in kelvin. It does not measure the ground or sea surface.',
      interpretation:'A swath-based atmospheric product. It can have gaps where the satellite did not observe or where a valid cloud-top retrieval was unavailable.'
    },
    MODIS_Aqua_Cloud_Top_Temp_Night: {
      title:'Cloud-top temperature', periodLabel:'Daily swath · nighttime', satellite:'Aqua / MODIS',
      resolution:'5 km sensor · 2 km browse image', unit:'Kelvin (K)', science:'Atmosphere',
      legendFile:'MODIS_Cloud_Top_Temp_H.png', sensor:'MYD06_L2 · Version 6.1',
      description:'Atmospheric temperature at detected cloud tops during the night overpass, shown in kelvin. It does not measure the ground or sea surface.',
      interpretation:'A swath-based atmospheric product. It can have gaps where the satellite did not observe or where a valid cloud-top retrieval was unavailable.'
    }
  };

  const THERMAL_OPTIONAL_LAYERS={
    modisNdvi:{layer:'MODIS_Terra_NDVI_8Day',label:'MODIS Terra · NDVI · 8-day',detail:'Vegetation greenness index · unitless browse imagery',statusId:'thermalAuxStatusModisNdvi',opacity:.70},
    modisEvi:{layer:'MODIS_Terra_L3_EVI_16Day',label:'MODIS Terra · EVI · 16-day',detail:'Enhanced vegetation index · unitless browse imagery',statusId:'thermalAuxStatusModisEvi',opacity:.70},
    weldNdvi:{layer:'Landsat_WELD_NDVI_Global_Monthly',label:'Landsat / WELD · NDVI · monthly',detail:'Monthly global vegetation-index browse imagery',statusId:'thermalAuxStatusWeldNdvi',opacity:.70}
  };

  function thermalSatellitePage() {
    const selectedDate = '';
    return pageHeading('Thermal Satellite','Explore eight thermal products and a separate monthly vegetation-index overlay from the map layer panel') +
      officialWarningStatusNotice() +
      '<section class="thermal-workspace thermal-workspace-enhanced">' +
        '<div class="thermal-workspace-head">' +
          '<div><div class="eyebrow">NASA EARTH OBSERVATION · GLOBAL DATA</div><h2>THERMAL IMAGERY EXPLORER</h2><p>Choose any of the eight thermal datasets from the layer panel inside the map.</p></div>' +
          '<div class="thermal-workspace-actions"><button class="secondary-btn" type="button" id="centerThermalWorld">◎ World</button><button class="secondary-btn" type="button" id="centerThermalIndia">⌖ India</button><button class="secondary-btn" type="button" id="centerThermalSelected">◎ Selected location</button><button class="primary-btn" type="button" id="refreshThermalViewer">↻ Refresh</button></div>' +
        '</div>' +
        '<div class="thermal-source-strip"><span class="thermal-live-dot"></span><strong>NASA GIBS imagery service</strong><span id="thermalServiceState">Waiting for map request</span><span class="thermal-source-separator">·</span><span id="thermalRequestCheckedAt">Not checked yet</span></div>' +
        '<div class="thermal-toolbar">' +
          '<label class="thermal-control thermal-date-control"><span>OBSERVATION DATE</span><input id="thermalDate" type="date" value="' + escapeHTML(selectedDate) + '" max="' + escapeHTML(isoDate()) + '"><small>Leave blank for NASA’s latest available date</small></label>' +
          '<label class="thermal-control"><span>MAP BACKGROUND</span><select id="thermalMapContext"><option value="street" selected>Street map + labels</option><option value="truecolor">NASA satellite true colour</option></select></label>' +
          '<label class="thermal-control thermal-opacity-control"><span>THERMAL OPACITY <strong id="thermalOpacityValue">40%</strong></span><input id="thermalOpacity" type="range" min="15" max="80" step="5" value="40"></label>' +
          '<label class="thermal-control thermal-opacity-control"><span>SUPPORTING LAYER OPACITY <strong id="thermalAuxOpacityValue">70%</strong></span><input id="thermalAuxOpacity" type="range" min="15" max="90" step="5" value="70"></label>' +
          '<button class="secondary-btn thermal-apply-btn" type="button" id="applyThermalLayer">Apply date / background</button>' +
        '</div>' +
        '<section class="thermal-product-detail content-card">' +
          '<div class="thermal-product-main"><div class="eyebrow">CURRENT MAP LAYER</div><h3 id="thermalLayerTitle">Land-surface temperature · Daily · daytime</h3><p id="thermalLayerDescription">Choose a thermal dataset from the map layer panel.</p><p class="thermal-interpretation" id="thermalInterpretation">Use the map’s layer picker to select a thermal product and independently switch vegetation-index overlays on or off.</p></div>' +
          '<div class="thermal-product-meta">' +
            '<div><span>Satellite / instrument</span><strong id="thermalSatelliteName">Terra / MODIS</strong></div>' +
            '<div><span>Sensor product</span><strong id="thermalSensorProduct">MOD11A1 · Version 6.1</strong></div>' +
            '<div><span>Spatial resolution</span><strong id="thermalResolution">1 km gridded product</strong></div>' +
            '<div><span>Measurement unit</span><strong id="thermalUnit">Kelvin (K)</strong></div>' +
            '<div><span>Observation period</span><strong id="thermalPeriod">Daily · daytime</strong></div>' +
            '<div><span>Date shown</span><strong id="thermalDateValue">Latest available</strong></div>' +
          '</div>' +
        '</section>' +
        '<section class="thermal-legend-card content-card">' +
          '<div class="thermal-legend-copy"><div class="eyebrow">HOW TO READ THE IMAGE</div><h3 id="thermalLegendTitle">NASA thermal colour scale</h3><p id="thermalLegendHelp">Select a dataset from the map panel to load its matching colour scale and measurement information.</p></div>' +
          '<div class="thermal-legend-visual"><img id="thermalLegendImage" alt="Official NASA GIBS colour scale for the selected thermal product" loading="eager"><span id="thermalLegendFallback">Choose a thermal layer to show its NASA colour scale.</span></div>' +
        '</section>' +
        '<div class="thermal-map-shell">' +
          '<div class="thermal-map-toolbar"><span class="eyebrow">MAP LAYERS · THERMAL PRODUCT + OPTIONAL VEGETATION OVERLAY</span><span id="thermalCursorReadout">Click the map to inspect coordinates</span><a id="thermalWorldviewLink" class="text-link" href="https://worldview.earthdata.nasa.gov/?l=Coastlines_15m,MODIS_Terra_Land_Surface_Temp_Day" target="_blank" rel="noopener noreferrer">Open selected layer in NASA Worldview ↗</a></div>' +
          '<div id="thermalMap" class="thermal-map" role="region" aria-label="Interactive NASA thermal satellite map with eight selectable thermal layers"></div>' +
          '<div class="thermal-map-caption"><span id="thermalMapStatus" role="status" aria-live="polite">Preparing NASA GIBS imagery…</span><span id="thermalMapDateLabel">Latest available product date · NASA GIBS default</span></div>' +
        '</div>' +
        '<section class="content-card thermal-reference-visual"><div><div class="eyebrow">HISTORICAL SATELLITE EXAMPLE · NASA AQUA / MODIS</div><h3>Land-surface temperature during the May 2003 heatwave</h3><p>NASA Earth Observatory describes this map as average land-surface temperatures measured by the MODIS instrument aboard the Aqua satellite from 1–24 May 2003. This is a historical composite, not a current observation or a live thermal image.</p><p class="data-note">NASA published the image on 7 June 2003. Pale yellow areas in the close-up represented average surface temperatures above 50 °C.</p><a class="text-link" href="https://science.nasa.gov/earth/earth-observatory/heatwave-in-southern-india-3522/" target="_blank" rel="noopener noreferrer">NASA Earth Observatory source ↗</a></div><img src="https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/3000/3522/lst_1-24may2003_lrg.jpg" alt="NASA Aqua MODIS average land-surface temperature map over India, 1–24 May 2003" loading="lazy"></section>' +
        '<div class="thermal-explain-grid">' +
          '<section class="content-card"><div class="eyebrow">LAND-SURFACE TEMPERATURE</div><h3>What is the ground temperature?</h3><p>Land-surface temperature is the radiometric temperature of the land surface retrieved by the satellite. It is different from the air temperature shown in FORECASTRA Weather.</p><p class="data-note">Water, cloud-covered pixels and invalid retrievals may be blank. Blank does not mean zero temperature.</p></section>' +
          '<section class="content-card"><div class="eyebrow">CLOUD-TOP TEMPERATURE</div><h3>What is the atmosphere temperature?</h3><p>Cloud-top temperature describes the temperature at the top of detected clouds. It can help study cloud systems, but it is not a direct rainfall amount or an official storm warning.</p><p class="data-note">Cloud-top and land-surface products measure different things. Do not compare them as though they were the same temperature variable.</p></section>' +
          '<section class="content-card"><div class="eyebrow">TIME AND DATA QUALITY</div><h3>When was this observed?</h3><p id="thermalTimeExplanation">The blank date requests NASA GIBS’s latest available layer date. The map refresh time is shown separately and is not the satellite acquisition time.</p><p class="data-note">Terra and Aqua are polar-orbiting satellites. They do not produce a new image of every location every minute.</p></section>' +
        '</div>' +
        '<section class="content-card thermal-source-note"><h3>DATA SOURCES AND METHODS</h3><p><a class="text-link" href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener noreferrer">NASA GIBS service documentation ↗</a> · <a class="text-link" href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA Worldview ↗</a> · <a class="text-link" href="https://www.mosdac.gov.in/gallery/" target="_blank" rel="noopener noreferrer">ISRO / MOSDAC gallery ↗</a></p><p class="data-note">FORECASTRA displays public NASA browse imagery. It does not calculate pixel temperatures from the coloured preview image. Use the linked NASA product documentation for the underlying science dataset and retrieval details.</p></section>' +
      '<section class="content-card thermal-source-note" style="margin-top:14px">' +
        '<div class="eyebrow">EXISTING SUPABASE ARCHIVE · MODIS TERRA / AQUA</div>' +
        '<div class="info-strip warning-strip" style="margin-top:10px">MODIS NDVI / EVI archive series remain withheld from location-specific charts and mapping: the imported tile identity conflicts with the companion pixel metadata. The optional vegetation map layer above is a separate Landsat WELD browse product, not the unresolved MODIS import.</div>' +
        '<h3>Stored thermal observations</h3>' +
        '<p class="data-note">This panel is separate from the NASA GIBS browse image above. It shows records already imported into FORECASTRA, not values extracted from map pixels.</p>' +
        '<div id="thermalArchiveSummary" class="coverage" role="status" aria-live="polite">Checking existing MODIS records…</div>' +
        '<div id="thermalArchiveQuality" class="info-strip warning-strip" style="margin-top:8px">Quality flags are being checked.</div>' +
        '<div class="archive-chart-heading" style="margin-top:16px"><div><div class="eyebrow">STORED VALUES · EXPLORATORY</div><h3>Day and night land-surface temperature</h3><p>Chart values are shown in °C after a single conversion from the stored physical Kelvin summaries. The table keeps original units. These 2015 tile-level sample means have no QC flags and are not QA-screened observations.</p></div></div>' +
        '<div class="chart-box"><canvas id="thermalArchiveChart"></canvas></div>' +
        '<div id="thermalArchiveChartStatus" class="archive-chart-status">Waiting for stored MODIS records…</div>' +
        '<div id="thermalArchiveTable" class="station-table-wrap" style="margin-top:10px"><div class="coverage">Loading stored records…</div></div>' +
      '</section>' +
      '</section>';
  }

  function setThermalMapContext(productDate = 'default') {
    const map = state.thermalMap;
    if (!map || !window.L) return;

    const context = $('thermalMapContext')?.value || 'street';
    const requestedTime = productDate && productDate !== 'default' ? productDate : 'default';
    const removeFromMap = layer => {
      if (layer && map.hasLayer(layer)) map.removeLayer(layer);
    };

    if (context === 'truecolor') {
      removeFromMap(state.thermalStreetLayer);

      // The NASA true-colour basemap is date-aware. Rebuild it only when its
      // requested date changes; keep it underneath the thermal science layer.
      if (state.thermalBaseLayer && state.thermalBaseLayer._forecastraTime !== requestedTime) {
        removeFromMap(state.thermalBaseLayer);
        state.thermalBaseLayer = null;
      }
      if (!state.thermalBaseLayer) {
        state.thermalBaseLayer = L.tileLayer.wms(THERMAL_WMS_URL, {
          layers: 'MODIS_Terra_CorrectedReflectance_TrueColor',
          styles: '',
          format: 'image/jpeg',
          transparent: false,
          version: '1.1.1',
          uppercase: true,
          time: requestedTime,
          maxZoom: 9,
          tileSize: 256,
          crossOrigin: true,
          attribution: 'Satellite true-colour imagery © NASA EOSDIS GIBS / MODIS'
        });
        state.thermalBaseLayer._forecastraTime = requestedTime;
      }
      if (!map.hasLayer(state.thermalBaseLayer)) state.thermalBaseLayer.addTo(map);
      state.thermalBaseLayer.bringToBack();
    } else {
      removeFromMap(state.thermalBaseLayer);
      if (!state.thermalStreetLayer) {
        state.thermalStreetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          crossOrigin: true,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        });
      }
      if (!map.hasLayer(state.thermalStreetLayer)) state.thermalStreetLayer.addTo(map);
      state.thermalStreetLayer.bringToBack();
    }

    // Keep the selected scientific raster above whichever reference basemap is active.
    if (state.thermalOverlay && map.hasLayer(state.thermalOverlay)) state.thermalOverlay.bringToFront();
    Object.values(state.thermalAuxiliaryLayers || {}).forEach(layer => {
      if (layer && map.hasLayer(layer)) layer.bringToFront();
    });
  }

  function setThermalMapStatus(message, isError = false) {
    state.thermalImageStatus = String(message || 'Thermal map status is unavailable.');
    if (state.page === 'Thermal Satellite') refreshPageQualityNotice();
    const node = $('thermalMapStatus');
    if (node) {
      node.textContent = message;
      node.classList.toggle('is-error', Boolean(isError));
    }
    const service = $('thermalServiceState');
    if (service) {
      service.textContent = isError ? 'Service response needs attention' : message;
      service.classList.toggle('is-error', Boolean(isError));
    }
  }

  function updateThermalLegend(productId, product) {
    const image = $('thermalLegendImage');
    const fallback = $('thermalLegendFallback');
    const title = $('thermalLegendTitle');
    const help = $('thermalLegendHelp');
    if (title) title.textContent = product.science + ' · ' + product.title + ' · ' + product.periodLabel;
    if (help) {
      help.textContent = product.science === 'Land surface'
        ? 'Colours encode land-surface temperature in kelvin (K). Use NASA’s numeric scale below. Blank areas are no-data or invalid retrievals, not zero degrees.'
        : 'Colours encode cloud-top temperature in kelvin (K). Use NASA’s numeric scale below. Blank areas mean no valid cloud-top retrieval or no satellite coverage.';
    }
    if (fallback) {
      fallback.hidden = false;
      fallback.textContent = 'Loading NASA’s official colour scale…';
    }
    if (image) {
      image.hidden = true;
      image.onload = () => {
        image.hidden = false;
        if (fallback) fallback.hidden = true;
      };
      image.onerror = () => {
        image.hidden = true;
        if (fallback) fallback.textContent = 'NASA’s legend graphic is unavailable. Use the Open in NASA Worldview link to inspect the selected layer and its scale.';
      };
      image.src = 'https://gibs.earthdata.nasa.gov/legends/' + product.legendFile;
    }
  }

  function thermalWmsLayer(layerId, productDate, options = {}) {
    const time = productDate && productDate !== 'default' ? productDate : 'default';
    return L.tileLayer.wms(THERMAL_WMS_URL, Object.assign({
      layers: layerId,
      styles: '',
      format: 'image/png',
      transparent: true,
      version: '1.1.1',
      uppercase: true,
      time,
      maxZoom: 9,
      tileSize: 256,
      crossOrigin: true,
      attribution: 'Thermal imagery © NASA EOSDIS GIBS / MODIS'
    }, options));
  }

  function setThermalAuxiliaryLayer(key,enabled){
    const map=state.thermalMap,definition=THERMAL_OPTIONAL_LAYERS[key];
    if(!map||!window.L||!definition)return;
    state.thermalAuxiliaryEnabled=state.thermalAuxiliaryEnabled||{};
    state.thermalAuxiliaryLayers=state.thermalAuxiliaryLayers||{};
    state.thermalAuxiliaryEnabled[key]=Boolean(enabled);
    const status=$(definition.statusId),existing=state.thermalAuxiliaryLayers[key];
    if(existing){try{map.removeLayer(existing);}catch{}delete state.thermalAuxiliaryLayers[key];}
    if(!enabled){
      if(status)status.textContent='Off';
      syncThermalMapLayerPicker();
      return;
    }
    const requestedDate=$('thermalDate')?.value||'default';
    const opacityValue=Number($('thermalAuxOpacity')?.value);
    const opacity=Number.isFinite(opacityValue)?Math.max(0,Math.min(1,opacityValue/100)):.70;
    if(status)status.textContent='Requesting NASA GIBS tiles…';
    const overlay=thermalWmsLayer(definition.layer,requestedDate,{
      format:'image/png',transparent:true,opacity,
      maxZoom:9,updateWhenIdle:true,keepBuffer:2,
      attribution:'Vegetation index browse imagery © NASA EOSDIS GIBS'
    });
    let loadedTiles=0,failedTiles=0;
    overlay.on('loading',()=>{
      if(state.thermalAuxiliaryLayers[key]===overlay&&status)status.textContent='Loading NASA GIBS imagery…';
    });
    overlay.on('tileload',()=>{loadedTiles+=1;});
    overlay.on('tileerror',()=>{
      failedTiles+=1;
      if(state.thermalAuxiliaryLayers[key]===overlay&&status&&loadedTiles===0)status.textContent='NASA returned a tile error · checking remaining tiles…';
    });
    overlay.on('load',()=>{
      if(state.thermalAuxiliaryLayers[key]!==overlay)return;
      const dateLabel=requestedDate==='default'?'NASA latest available date':('requested '+requestedDate);
      if(loadedTiles>0&&failedTiles===0){if(status)status.textContent='Tiles loaded · '+loadedTiles+' successful · '+dateLabel+'.';}
      else if(loadedTiles>0){if(status)status.textContent='Partial imagery · '+loadedTiles+' tiles loaded, '+failedTiles+' failed · '+dateLabel+'.';}
      else if(status){status.textContent='No usable image tiles returned · check date, zoom or NASA layer availability.';}
    });
    overlay.addTo(map);
    state.thermalAuxiliaryLayers[key]=overlay;
    syncThermalMapLayerPicker();
  }
  function thermalMapLayerLabel(product) {
    const spacecraft = String(product.satellite || '').split('/')[0].trim();
    const variable = product.science === 'Land surface' ? 'Land surface' : 'Cloud top';
    const period = String(product.periodLabel || '').split('·').pop().trim();
    return spacecraft + ' · ' + variable + ' · ' + period;
  }

  function buildThermalMapLayerPicker(map){
    if(state.thermalLayerControl){state.thermalLayerControl.remove();state.thermalLayerControl=null;}
    const control=L.control({position:'topright'});
    control.onAdd=()=>{
      const container=L.DomUtil.create('section','thermal-map-layer-picker');
      container.setAttribute('aria-label','Thermal satellite and environmental map layers');
      const entries=Object.entries(THERMAL_PRODUCTS);
      const land=entries.filter(([,product])=>product.science==='Land surface');
      const clouds=entries.filter(([,product])=>product.science==='Atmosphere');
      const makeOption=([id,product])=>{
        const checked=id===state.thermalSelectedProduct?' checked':'';
        return '<label class="thermal-map-layer-option"><input type="radio" name="thermalMapLayerChoice" value="'+escapeHTML(id)+'"'+checked+'><span>'+escapeHTML(thermalMapLayerLabel(product))+'</span></label>';
      };
      const auxiliary=Object.entries(THERMAL_OPTIONAL_LAYERS).map(([key,definition])=>{
        const checked=state.thermalAuxiliaryEnabled?.[key]?' checked':'';
        return '<label class="thermal-map-layer-option thermal-map-layer-check"><input type="checkbox" data-thermal-aux-layer="'+escapeHTML(key)+'"'+checked+'><span>'+escapeHTML(definition.label)+'<small>'+escapeHTML(definition.detail)+'</small><small id="'+escapeHTML(definition.statusId)+'">'+(checked?'Selected · waiting for tiles':'Off')+'</small></span></label>';
      }).join('');
      container.innerHTML=
        '<div class="thermal-map-layer-heading"><strong>MAP LAYERS</strong><span>Thermal + independent overlays</span></div>'+
        '<div class="thermal-map-layer-group"><div class="thermal-map-layer-group-title">THERMAL PRODUCT · CHOOSE ONE</div>'+land.map(makeOption).join('')+clouds.map(makeOption).join('')+'</div>'+
        '<div class="thermal-map-layer-group"><div class="thermal-map-layer-group-title">VEGETATION · INDEPENDENT OVERLAYS</div>'+auxiliary+'</div>'+
        '<div class="thermal-map-layer-footer">Thermal selection replaces only the thermal product. Each vegetation overlay has its own on/off control and can remain visible with the thermal layer.</div>';
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      container.addEventListener('change',event=>{
        const target=event.target;
        if(target&&target.matches('input[name="thermalMapLayerChoice"]'))selectThermalMapLayer(target.value);
        else if(target&&target.matches('input[data-thermal-aux-layer]'))setThermalAuxiliaryLayer(target.dataset.thermalAuxLayer,target.checked);
      });
      return container;
    };
    control.addTo(map);
    state.thermalLayerControl=control;
  }
  function syncThermalMapLayerPicker(){
    document.querySelectorAll('input[name="thermalMapLayerChoice"]').forEach(input=>{input.checked=input.value===state.thermalSelectedProduct;});
    document.querySelectorAll('input[data-thermal-aux-layer]').forEach(input=>{input.checked=Boolean(state.thermalAuxiliaryEnabled?.[input.dataset.thermalAuxLayer]);});
  }

  function updateThermalProductInfo(productId, product, productDate, checkedAt) {
    const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
    setText('thermalLayerTitle', thermalMapLayerLabel(product) + ' · ' + product.periodLabel);
    setText('thermalLayerDescription', product.description);
    setText('thermalInterpretation', product.interpretation);
    setText('thermalSatelliteName', product.satellite);
    setText('thermalSensorProduct', product.sensor);
    setText('thermalResolution', product.resolution);
    setText('thermalUnit', product.unit);
    setText('thermalPeriod', product.periodLabel);
    setText('thermalDateValue', productDate === 'default' ? 'Latest available' : productDate);
    setText('thermalMapDateLabel', productDate === 'default'
      ? 'Date: NASA GIBS latest available layer default · exact overpass time not exposed by this browse map'
      : 'Requested product date: ' + productDate + ' · NASA may snap to the nearest available date');
    setText('thermalRequestCheckedAt', 'Page request checked: ' + checkedAt);
    setText('thermalTimeExplanation', productDate === 'default'
      ? 'The blank date requests NASA GIBS’s latest available date for this layer. The exact acquisition time is not exposed by this browse map. The page request time is displayed separately.'
      : 'The selected date is the requested product date. NASA may snap to the nearest available date. The page request time is not the satellite acquisition time.');
    const worldView = $('thermalWorldviewLink');
    if (worldView) worldView.href = 'https://worldview.earthdata.nasa.gov/?l=Coastlines_15m,' + encodeURIComponent(productId);
  }

  function selectThermalMapLayer(productId) {
    if (!THERMAL_PRODUCTS[productId]) return;
    state.thermalSelectedProduct = productId;
    syncThermalMapLayerPicker();
    applyThermalLayer();
  }

  function applyThermalLayer() {
    const map = state.thermalMap;
    if (!map || !window.L) return;
    const requestToken = (state.thermalRequestToken || 0) + 1;
    state.thermalRequestToken = requestToken;
    const productId = state.thermalSelectedProduct || 'MODIS_Terra_Land_Surface_Temp_Day';
    const product = THERMAL_PRODUCTS[productId];
    if (!product) {
      setThermalMapStatus('The selected thermal product is not recognised.', true);
      return;
    }
    const today = isoDate();
    const dateInput = $('thermalDate');
    let productDate = dateInput?.value || 'default';
    if (productDate !== 'default' && productDate > today) {
      productDate = today;
      if (dateInput) dateInput.value = today;
    }
    if (productDate !== 'default' && !/^\d{4}-\d{2}-\d{2}$/.test(productDate)) {
      setThermalMapStatus('Choose a valid date, or clear the date field to request NASA’s latest available layer.', true);
      return;
    }

    const checkedAt = new Date().toLocaleString(languageLocale(), {timeZone:'Asia/Kolkata', dateStyle:'medium', timeStyle:'medium'});
    setThermalMapStatus('Requesting ' + product.title.toLowerCase() + ' imagery from NASA GIBS…');
    setThermalMapContext(productDate);
    if (state.thermalOverlay) {
      map.removeLayer(state.thermalOverlay);
      state.thermalOverlay = null;
    }
    const opacity = Number($('thermalOpacity')?.value || 40) / 100;
    const overlay = thermalWmsLayer(productId, productDate, {
      format: 'image/png',
      transparent: true,
      opacity,
      updateWhenIdle: true,
      keepBuffer: 2,
      attribution: 'Thermal imagery © NASA EOSDIS GIBS / MODIS'
    });
    let successfulTiles = 0;
    let failedTiles = 0;
    overlay.on('loading', () => setThermalMapStatus(productDate === 'default'
      ? 'Loading NASA GIBS’s latest available ' + product.title.toLowerCase() + '…'
      : 'Loading ' + product.title.toLowerCase() + ' for ' + productDate + '…'));
    overlay.on('tileload', () => { successfulTiles += 1; });
    overlay.on('tileerror', () => { failedTiles += 1; });
    overlay.on('load', () => {
      if (requestToken !== state.thermalRequestToken) return;
      if (successfulTiles > 0 && failedTiles === 0) {
        setThermalMapStatus('NASA GIBS WMS returned ' + successfulTiles + ' tiles for ' + productId + '. Blank patches can mean no swath, cloud masking or no valid retrieval.');
      } else if (successfulTiles > 0) {
        setThermalMapStatus('NASA GIBS WMS returned ' + successfulTiles + ' tiles but ' + failedTiles + ' failed. Check the date, zoom level or NASA layer availability.', true);
      } else {
        setThermalMapStatus('NASA GIBS WMS returned no successful image tiles for ' + productId + '. The request may have failed or the selected date/area may have no usable retrievals. Try a nearby date or open NASA Worldview.', true);
      }
    });
    overlay.addTo(map);
    state.thermalOverlay = overlay;
    updateThermalProductInfo(productId, product, productDate, checkedAt);
    Object.entries(state.thermalAuxiliaryEnabled||{}).filter(([,enabled])=>enabled).forEach(([key])=>setThermalAuxiliaryLayer(key,true));
    const opacityValue = $('thermalOpacityValue');
    if (opacityValue) opacityValue.textContent = Math.round(opacity * 100) + '%';
    updateThermalLegend(productId, product);
    syncThermalMapLayerPicker();
  }

  function initThermalMap() {
    const element = $('thermalMap');
    if (!element) return;
    if (!window.L) {
      setThermalMapStatus('The interactive map library did not load. Check your connection and refresh the page.', true);
      return;
    }
    if (state.thermalMap) {
      state.thermalMap.remove();
      state.thermalMap = null;
      state.thermalOverlay = null;
      state.thermalBaseLayer = null;
      state.thermalStreetLayer = null;
      state.thermalLocationMarker = null;
      state.thermalLayerControl = null;
      state.thermalAuxiliaryLayers = {};
    }
    const initialLat = Number.isFinite(state.location?.lat) ? state.location.lat : 20.5937;
    const initialLon = Number.isFinite(state.location?.lon) ? state.location.lon : 78.9629;
    const map = L.map(element, {scrollWheelZoom:true, zoomControl:true, preferCanvas:true}).setView([initialLat, initialLon], 5);
    state.thermalMap = map;
    L.control.scale({imperial:false, metric:true, position:'bottomleft'}).addTo(map);
    state.thermalLocationMarker = L.circleMarker([initialLat, initialLon], {
      radius:6, color:'#ffffff', weight:2, fillColor:'#27c4df', fillOpacity:1
    }).addTo(map).bindPopup('Selected FORECASTRA location');
    map.on('click', event => {
      const lat = event.latlng.lat.toFixed(4);
      const lon = event.latlng.lng.toFixed(4);
      const readout = $('thermalCursorReadout');
      if (readout) readout.textContent = 'Map point: ' + lat + '°, ' + lon + '°';
    });
    setThermalMapContext('default');
    buildThermalMapLayerPicker(map);
    map.whenReady(() => {
      map.invalidateSize();
      applyThermalLayer();
    });
    window.requestAnimationFrame(() => map.invalidateSize());
  }

  function renderPsmSlChennaiChart() {
    const status=$('psmslChennaiStatus');
    if(!status||!Array.isArray(state.psmslChennaiRows))return;
    const rows=state.psmslChennaiRows;
    const numeric=rows.filter(row=>row.relative_sea_level_mm!==null&&row.relative_sea_level_mm!==undefined);
    const missing=rows.length-numeric.length;
    const flagged=rows.filter(row=>row.attention_flag&&row.attention_flag!=='000').length;
    chart('psmslChennaiChart','line',rows.map(row=>String(row.observation_month)),[{
      label:'Monthly relative sea level · PSMSL RLR (mm)',
      data:rows.map(row=>row.relative_sea_level_mm===null?null:Number(row.relative_sea_level_mm)),
      borderColor:'#45b9d6',pointRadius:0,tension:0
    }],{scales:{y:{title:{display:true,text:'Relative sea level (mm RLR)'}},x:{ticks:{maxTicksLimit:10}}}});
    status.textContent='PSMSL station 205 · Chennai · '+rows.length.toLocaleString(languageLocale())+
      ' month rows · '+numeric.length.toLocaleString(languageLocale())+' numeric · '+
      missing.toLocaleString(languageLocale())+' missing (shown as gaps) · '+flagged+
      ' attention-flagged rows · 1916-01 to 2023-11 · reported completeness about 63%.';
  }

  async function loadPsmSlChennai() {
    const status=$('psmslChennaiStatus');
    if(!status)return;
    if(Array.isArray(state.psmslChennaiRows)){
      renderPsmSlChennaiChart();
      return;
    }
    if(state.psmslChennaiLoading)return;
    if(!state.supabase){
      status.textContent='Supabase is not connected; the PSMSL monthly gauge series could not be read.';
      return;
    }
    state.psmslChennaiLoading=true;
    status.textContent='Loading official PSMSL Chennai station 205 monthly values…';
    try{
      const {data,error}=await state.supabase.from('psmsl_observations')
        .select('observation_month,decimal_year,relative_sea_level_mm,missing_days,attention_flag,station_id,station_identity_status')
        .eq('station_id','205').order('decimal_year',{ascending:true}).limit(1500);
      if(error)throw error;
      if(!Array.isArray(data)||!data.length)throw new Error('No station 205 monthly records were returned.');
      state.psmslChennaiRows=data;
      state.psmslChennaiFetchedAt=new Date().toISOString();
      if(state.page==='Ocean & Tsunami')renderPsmSlChennaiChart();
    }catch(error){
      status.innerHTML='<span class="warning-text">Chennai tide-gauge archive unavailable: '+escapeHTML(error?.message||String(error))+'</span>';
    }finally{
      state.psmslChennaiLoading=false;
    }
  }

  function oceanIntelligencePage() {
    const o=state.ocean,cur=o?.current||{},hour=o?.hourly||{};
    const marineCurrentTime=cur.time||'';
    const localMarineHour=new Intl.DateTimeFormat('en-CA',{timeZone:state.weather?.timezone||'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).format(new Date()).replace(', ','T');
    const idxFound=(hour.time||[]).findIndex(t=>t>=(marineCurrentTime||localMarineHour));
    const idx=idxFound>=0?idxFound:0;
    const tide=hour.sea_level_height_msl?.[idx]??hour.sea_level_height_msl?.[0];
    const warning=state.tsunamiCheck, official=state.oceanOfficial, daily=o?.daily||{};
    const tideGauge=official?.tideGauge||{};
    const tideStationRows=tideGauge.rows||[];
    const tideGaugeRows=tideStationRows.slice(0,24).map((item,i)=>{
      const row=Array.isArray(item)?item:(item?.row||[]);
      const cells=row.map(cell=>escapeHTML(cell)).join(' · ');
      return '<tr><td>'+escapeHTML('Directory record '+(i+1))+'</td><td>'+cells+'</td></tr>';
    }).join('');
    const tideAge=tideGauge.newestReportAgeMinutes;
    const tideFreshnessLabel=tideGauge.freshness==='recent'?'LATEST REPORT ≤ 1 HOUR':tideGauge.freshness==='delayed'?'LATEST REPORT 1–6 HOURS OLD':tideGauge.freshness==='stale'?'LATEST REPORT > 6 HOURS OLD':'FRESHNESS NOT VERIFIED';
    const dailyRows=(daily.time||[]).map((day,i)=>'<tr><td>'+escapeHTML(day)+'</td><td>'+num(daily.wave_height_max?.[i])+' m</td><td>'+num(daily.wind_wave_height_max?.[i])+' m</td><td>'+num(daily.swell_wave_height_max?.[i])+' m</td><td>'+num(daily.wave_period_max?.[i])+' s</td></tr>').join('');
    const officialStatus=official?.tsunami?.status;
    const officialChecked=official?.checkedAt?new Date(official.checkedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'No successful check recorded';
    const officialReason=official?.tsunami?.excerpt?escapeHTML(official.tsunami.excerpt):'The INCOIS page could not be retrieved or its current status could not be reliably identified.';
    const tsunamiCard=officialStatus==='no_tsunami'
      ? '<div class="info-strip warning-strip"><strong>INCOIS PAGE SNAPSHOT · NO TSUNAMI-RELATED TEXT DETECTED IN THIS FETCH</strong><br>Last checked: '+escapeHTML(officialChecked)+' IST. This describes only the fetched page text, not the current hazard state. It is not proof that no tsunami exists, not a location-specific assessment and never a safety clearance. Recheck INCOIS directly for current bulletins and instructions.</div>'
      : officialStatus==='bulletin_present'
        ? '<div class="info-strip warning-strip"><strong>TSUNAMI-RELATED BULLETIN TEXT DETECTED · VERIFY NOW</strong><br>FORECASTRA has not independently interpreted this text as a confirmed warning for your location. Open the official INCOIS bulletin immediately and follow its instructions and local-authority directions.</div>'
        : '<div class="info-strip warning-strip"><strong>STATUS UNKNOWN · NOT A SAFETY CLEARANCE</strong><br>FORECASTRA could not retrieve and validate a current INCOIS tsunami bulletin. We cannot confirm whether an alert is active. Unknown does not mean “No Tsunami”, and it does not mean the coast is safe. Check the official INCOIS bulletin directly.</div>';
    const status=o?'MARINE MODEL CONNECTED':'WAITING FOR MARINE DATA';
    const bprRows=official?.bpr?.rows||[];
    const bprTable=bprRows.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>INCOIS station page fields</th></tr></thead><tbody>'+bprRows.slice(0,12).map(row=>'<tr><td>'+row.map(cell=>escapeHTML(cell)).join(' · ')+'</td></tr>').join('')+'</tbody></table></div>'
      : '<p class="data-note">Station directory could not be read in this refresh. No bottom-pressure measurements are fabricated.</p>';
    const quakes=state.oceanQuakes||[];
    const quakeList=quakes.length
      ? '<div class="coverage">'+quakes.map(q=>'<div class="hazard-row"><span><strong>M '+escapeHTML(q.mag??'—')+'</strong> · '+escapeHTML(q.place||'Location unavailable')+'<br><small>'+escapeHTML(new Date(q.time).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}))+' IST · '+escapeHTML(q.distanceKm)+' km from selected point</small></span><a class="text-link" href="'+escapeHTML(q.url)+'" target="_blank" rel="noopener noreferrer">USGS ↗</a></div>').join('')+'</div>'
      : '<p class="data-note">No nearby events were returned in the current 24-hour USGS feed, or the feed could not be read. This does not establish tsunami safety.</p>';
    return `${pageHeading('Ocean & Tsunami Intelligence','Ocean observations, marine forecasts, tide estimates, seismic context and official tsunami-status checks', '<button class="primary-btn" id="refreshOcean">↻ Refresh all ocean data</button>')}
      <div class="cyclone-hero"><div><div class="eyebrow">FORECASTRA · INDIAN OCEAN OBSERVATION</div><h2>OCEAN & TSUNAMI MONITOR</h2><p>Selected point: ${escapeHTML(state.location.name)} · ${state.location.lat.toFixed(3)}, ${state.location.lon.toFixed(3)} · All feeds shown with source and observation type.</p></div><div class="cyclone-updated"><span class="status-pill ${o?'on':'off'}">${status}</span><small>Last marine update</small><strong>${state.oceanFetchedAt?escapeHTML(new Date(state.oceanFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not available'}</strong></div></div>
      ${coastalSafetyNotice()}
      ${officialWarningStatusNotice()}
      <section class="content-card"><div class="cyclone-section-head"><h3>OFFICIAL TSUNAMI WARNING STATUS · INCOIS</h3><a class="text-link" href="https://tsunami.incois.gov.in/TEWS/" target="_blank" rel="noopener noreferrer">Open official INCOIS bulletin ↗</a></div>${tsunamiCard}
        <p class="data-note"><strong>Portal response:</strong> ${officialReason}</p>
        <p class="data-note"><strong>Last server check:</strong> ${escapeHTML(officialChecked)} IST. A successful page fetch does not guarantee that a fresh warning feed or location-specific bulletin was received.</p>
        <p class="data-note">Tsunami alerts must be interpreted from authorised warning-centre bulletins. Marine forecasts, ordinary waves, tides, sea temperature, currents and earthquake feeds cannot confirm or rule out a tsunami.</p></section>
      <section class="content-card warning-strip" role="note" aria-label="Ocean data limitations" style="margin-top:14px"><h3>OCEAN DATA LIMITATIONS · READ BEFORE INTERPRETING</h3><ul><li>Wave height, wave period, currents and model sea level are numerical model estimates, not official tsunami warnings or certified local tide predictions.</li><li>The INCOIS tide-gauge directory lists station metadata and reported timestamps; it is not a measured sea-level time series. No station reading is shown unless a timestamped measurement feed is verified.</li><li>The INCOIS / NOAA daily SST product is a daily 0.25° gridded sea-surface temperature analysis, not an hourly local ocean thermometer or a tsunami indicator.</li><li>INSAT thermal imagery shows thermal-infrared surface information; it cannot detect or rule out a tsunami.</li><li>USGS earthquake events are seismic catalogue records. An earthquake feed alone does not establish whether a tsunami was generated or whether a coast is safe.</li><li>Missing, delayed, stale or inaccessible sources must remain UNKNOWN / UNAVAILABLE, never interpreted as zero, no event or all-clear.</li></ul><p><strong>For protective action, use current INCOIS bulletins and instructions from local authorities. Do not wait for FORECASTRA.</strong></p></section>
      <div class="two-col ocean-observation-grid">
        ${panel('INCOIS TIDE-GAUGE DIRECTORY · REPORT TIMESTAMP CHECK','Official directory response · parsed report timestamps where available · not a sea-level time series',`<div class="ocean-freshness-summary"><strong>${escapeHTML(tideFreshnessLabel)}</strong><span>${Number.isFinite(Number(tideAge))?'Newest report '+Math.round(Number(tideAge))+' minutes old':'No verified station timestamp'}</span><span>${Number(tideGauge.stationCount)||0} stations with readable report timestamps</span></div><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>DIRECTORY RECORD</th><th>REPORTED FIELDS AS PUBLISHED</th></tr></thead><tbody>${tideGaugeRows||'<tr><td colspan="2">The INCOIS tide-gauge directory could not be read.</td></tr>'}</tbody></table></div><p class="data-note">${escapeHTML(tideGauge.note||'The INCOIS station directory is not a live sea-level measurement series.')}</p><a class="text-link" href="https://tsunami.incois.gov.in/TEWS/Link.do?function=tgStationList" target="_blank" rel="noopener noreferrer">Open official tide-gauge list ↗</a>`)}
        ${panel('INCOIS / NOAA DAILY SEA-SURFACE TEMPERATURE DATA','Daily gridded product · 0.25° spatial grid · not minute-by-minute',`<p class="data-note">INCOIS ERDDAP lists the Daily-OI-V2 sea-surface temperature and anomaly dataset (ship, buoy and satellite inputs including AVHRR/AMSR). FORECASTRA has not successfully ingested that daily grid yet; the link is provided for direct source inspection. The separate Open-Meteo marine model series above is model output, not a replacement for OISST.</p><div class="list-row"><span>Variable</span><strong>Daily SST (°C)</strong></div><div class="list-row"><span>Second variable</span><strong>SST anomaly (°C)</strong></div><div class="list-row"><span>Grid spacing</span><strong>0.25°</strong></div><a class="text-link" href="https://erddap.incois.gov.in/erddap/griddap/NOAA_AVHRR_AMSR_datasets.html" target="_blank" rel="noopener noreferrer">Open INCOIS ERDDAP data access ↗</a>`)}
      </div>
      <div class="metric-grid">
        ${metric('SIGNIFICANT WAVE HEIGHT',num(cur.wave_height),'m','Modelled significant sea state')}
        ${metric('WAVE PERIOD',num(cur.wave_period),'s','Dominant wave period')}
        ${metric('WIND-WAVE HEIGHT',num(cur.wind_wave_height),'m','Locally generated wind-wave component')}
        ${metric('PRIMARY SWELL HEIGHT',num(cur.swell_wave_height),'m','Longer-period swell component')}
        ${metric('SECONDARY SWELL HEIGHT',num(hour.secondary_swell_wave_height?.[idx]),'m','Additional swell system when available')}
        ${metric('SEA-SURFACE TEMPERATURE',num(cur.sea_surface_temperature),'°C','Marine model / analysis')}
        ${metric('OCEAN CURRENT SPEED',num(cur.ocean_current_velocity),'km/h','Modelled current velocity')}
        ${metric('SEA LEVEL · TIDE',num(tide),'m','Model estimate relative to mean sea level')}
        ${metric('WIND SPEED',num(state.weather?.current?.wind_speed_10m),'km/h','Atmospheric wind at 10 m')}
        ${metric('WIND DIRECTION',num(state.weather?.current?.wind_direction_10m,0),'°','Meteorological direction')}
      </div>
      <div class="two-col">
        ${panel('WAVE, WIND-WAVE & SWELL FORECAST','Next 48 hours · numerical marine model output','<div class="chart-box"><canvas id="oceanWaveChart"></canvas></div>')}
        ${panel('SEA-LEVEL / TIDE ESTIMATE','Hourly model output · not a local tide-gauge observation','<div class="chart-box"><canvas id="oceanTideChart"></canvas></div>')}
      </div>
      ${panel('SEA-SURFACE TEMPERATURE · MARINE MODEL','Hourly gridded model estimate · separate from INSAT thermal imagery and in-situ buoy measurements','<div class="chart-box"><canvas id="oceanSstChart"></canvas></div>')}
      <section class="content-card ocean-psmsl-card"><div class="cyclone-section-head"><h3>CHENNAI HISTORICAL TIDE GAUGE · PSMSL STATION 205</h3><a class="text-link" href="https://psmsl.org/data/obtaining/stations/205.php" target="_blank" rel="noopener noreferrer">Official PSMSL station record ↗</a></div><div class="info-strip" id="psmslChennaiStatus">Loading official monthly gauge records…</div><div class="chart-box"><canvas id="psmslChennaiChart"></canvas></div><p class="data-note">Monthly Revised Local Reference (RLR) sea-level values in millimetres, relative to the station's local datum. The source reports about 63% completeness; missing months remain gaps and flagged months are retained. This is a historical tide-gauge archive, not a live tide reading, tsunami sensor or tsunami warning.</p></section>
      <section class="content-card" style="margin-top:12px"><div class="cyclone-section-head"><h3>STORED CHENNAI MARINE MODEL SERIES · OPEN-METEO</h3><span>Recent model archive + forecast</span></div><div id="marineModelEvidenceStatus" class="info-strip">Loading stored hourly marine model values…</div><div class="two-col"><div><h4>HOURLY WAVE HEIGHT · METRES</h4><div class="chart-box"><canvas id="marineModelWaveChart"></canvas></div></div><div><h4>HOURLY SEA-SURFACE TEMPERATURE · °C</h4><div class="chart-box"><canvas id="marineModelSstChart"></canvas></div></div></div><p class="data-note">The stored series uses the provider-selected sea-grid cell near Chennai. Past hours are archived model output and future hours are forecast output. Neither is a direct buoy measurement, verified tide-gauge record or tsunami warning.</p></section>
      ${panel('7-DAY DAILY SEA-STATE OUTLOOK','Daily maxima from the selected marine model · not an official warning', '<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Wave max</th><th>Wind-wave max</th><th>Swell max</th><th>Wave period max</th></tr></thead><tbody>'+(dailyRows||'<tr><td colspan="5">Daily marine outlook unavailable.</td></tr>')+'</tbody></table></div>')}
      <div class="two-col">
        ${panel('OCEAN CURRENTS & WAVE DIRECTIONS','Directions use degrees clockwise from north',`<div class="coverage"><div class="hazard-row"><span>Current speed</span><strong>${num(cur.ocean_current_velocity)} km/h</strong></div><div class="hazard-row"><span>Current direction</span><strong>${num(cur.ocean_current_direction,0)}°</strong></div><div class="hazard-row"><span>Wave direction (from)</span><strong>${num(cur.wave_direction,0)}°</strong></div><div class="hazard-row"><span>Wind-wave direction (from)</span><strong>${num(cur.wind_wave_direction,0)}°</strong></div><div class="hazard-row"><span>Swell direction (from)</span><strong>${num(cur.swell_wave_direction,0)}°</strong></div><div class="hazard-row"><span>Swell period</span><strong>${num(cur.swell_wave_period)} s</strong></div><div class="hazard-row"><span>Swell peak period</span><strong>${num(cur.swell_wave_peak_period)} s</strong></div><div class="hazard-row"><span>Wind-wave period</span><strong>${num(cur.wind_wave_period)} s</strong></div><div class="hazard-row"><span>Wave peak period</span><strong>${num(cur.wave_peak_period)} s</strong></div><div class="hazard-row"><span>Secondary swell</span><strong>${num(hour.secondary_swell_wave_height?.[idx])} m</strong></div></div>`)}
        ${panel('ATMOSPHERIC & DEEP-OCEAN PRESSURE','Atmospheric pressure is not seabed pressure',`<div class="coverage"><div class="hazard-row"><span>Atmospheric sea-level pressure</span><strong>${num(state.weather?.current?.pressure_msl)} hPa</strong></div><div class="hazard-row"><span>Inverted-barometer sea-level contribution</span><strong>${num(hour.invert_barometer_height?.[idx])} m</strong></div><div class="hazard-row"><span>Bottom-pressure recorder (BPR)</span><strong>${official?.bpr?.pageReachable?'Station directory reachable · no live value':'Not connected'}</strong></div><p class="data-note">A station directory is metadata, not a live pressure time series. No BPR readings are displayed unless a timestamped official measurement feed is verified.</p></div>`)}
      </div>
      <div class="two-col">
        ${panel('RECENT EARTHQUAKES NEAR SELECTED COAST','USGS global earthquake catalogue · past 24 hours · within 1,000 km',quakeList)}
        ${panel('INCOIS DEEP-OCEAN SENSOR DIRECTORY','BPR station directory status · not a live sensor feed',bprTable+'<p><a class="text-link" href="https://tsunami.incois.gov.in/TEWS/doars.jsp" target="_blank" rel="noopener noreferrer">INCOIS buoy network ↗</a></p>')}
      </div>
      <section class="content-card"><div class="cyclone-section-head"><h3>DATA SOURCES, SATELLITES & LIMITATIONS</h3><span>Live connection state</span></div>
        <div class="list-row"><span>Marine waves, swell, currents, sea temperature</span><strong class="${o?'':'cyclone-source-error'}">${o?'OPEN-METEO MARINE · CONNECTED':'UNAVAILABLE'}</strong></div>
        <div class="list-row"><span>Official tsunami portal</span><strong>${officialStatus==='no_tsunami'?'PAGE SNAPSHOT ONLY · NO TSUNAMI TEXT FOUND':officialStatus==='bulletin_present'?'BULLETIN TEXT DETECTED':'STATUS NOT VERIFIED'}</strong></div>
        <div class="list-row"><span>USGS earthquake catalogue</span><strong>${state.oceanQuakesFetchedAt?'CONNECTED · 24-HOUR FEED':'NOT VERIFIED'}</strong></div>
        <div class="list-row"><span>INSAT-3D/3DR thermal imagery</span><strong>MOSDAC VIEWER LINKED · HALF-HOURLY PRODUCT</strong></div>
        <div class="list-row"><span>INCOIS tide-gauge station directory</span><strong>${tideGauge.pageReachable?'DIRECTORY CONNECTED · '+(Number(tideGauge.stationCount)||0)+' TIMESTAMPED STATIONS':'NOT VERIFIED'}</strong></div>
        <div class="list-row"><span>NOAA / INCOIS daily OISST gridded archive</span><strong>CATALOGUED · NOT INGESTED</strong></div><div class="list-row"><span>Open-Meteo marine hourly model archive / forecast</span><strong>STORED · 6 VARIABLES</strong></div>
        <div class="list-row"><span>INCOIS BPR live pressure series</span><strong>NOT CONNECTED</strong></div>
        <p class="data-note">The MOSDAC viewer supplies thermal infrared imagery; imagery is not itself a tsunami sensor. INCOIS tide-gauge information displayed here is station-directory metadata with last-reported times, not the measured sea-level values. The ERDDAP SST dataset is daily gridded data. The historical Chennai PSMSL station 205 monthly tide-gauge series is now ingested (1916–2023; about 63% source completeness). It is not a live gauge feed; live BPR measurements are still not connected. Model sea level is not a certified local tide prediction.</p>
        <p><a class="text-link" href="https://open-meteo.com/en/docs/marine-weather-api" target="_blank" rel="noopener noreferrer">Marine API documentation ↗</a> · <a class="text-link" href="https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson" target="_blank" rel="noopener noreferrer">USGS earthquake feed ↗</a> · <a class="text-link" href="https://worldview.earthdata.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA Worldview ↗</a> · <a class="text-link" href="https://tsunami.incois.gov.in/TEWS/" target="_blank" rel="noopener noreferrer">INCOIS tsunami warning ↗</a></p>
      </section>
`;
  }
  async function loadMarineModelEvidence() {
    const status=$('marineModelEvidenceStatus');
    if(!status)return;
    if(!state.supabase){
      status.textContent='Supabase is not connected; stored hourly marine model data could not be read.';
      return;
    }
    status.textContent='Loading stored Open-Meteo marine model values…';
    try{
      const {data,error}=await state.supabase.from('marine_model_observations')
        .select('valid_at,value,variable,record_kind,model_name,source_run_at,latitude,longitude')
        .eq('dataset_key','open-meteo-marine-chennai-hourly')
        .eq('region_key','chennai_nearshore_sea_grid')
        .in('variable',['wave_height','sea_surface_temperature'])
        .order('valid_at',{ascending:true})
        .limit(1000);
      if(error)throw error;
      const rows=Array.isArray(data)?data:[];
      if(!rows.length){
        status.textContent='No stored hourly marine model rows were returned. This is not evidence of calm seas or safe coastal conditions.';
        return;
      }
      const validTimes=[...new Set(rows.map(row=>String(row.valid_at)))].sort();
      const makeSeries=(variable,kind)=>{
        const byTime=new Map(rows.filter(row=>row.variable===variable&&row.record_kind===kind)
          .map(row=>[String(row.valid_at),Number(row.value)]));
        return validTimes.map(time=>byTime.has(time)?byTime.get(time):null);
      };
      if(rows.some(row=>row.variable==='wave_height')){
        chart('marineModelWaveChart','line',validTimes.map(time=>time.slice(5,16)),[
          {label:'Recent archived model output · wave height (m)',data:makeSeries('wave_height','recent_model_archive'),borderColor:'#45b9d6',pointRadius:0,tension:.12,spanGaps:false},
          {label:'Forecast · wave height (m)',data:makeSeries('wave_height','forecast'),borderColor:'#e5a13b',pointRadius:0,tension:.12,spanGaps:false}
        ],{scales:{y:{beginAtZero:true,title:{display:true,text:'Wave height (m)'}},x:{ticks:{maxTicksLimit:10}}}});
      }
      if(rows.some(row=>row.variable==='sea_surface_temperature')){
        chart('marineModelSstChart','line',validTimes.map(time=>time.slice(5,16)),[
          {label:'Recent archived model output · SST (°C)',data:makeSeries('sea_surface_temperature','recent_model_archive'),borderColor:'#45b9d6',pointRadius:0,tension:.12,spanGaps:false},
          {label:'Forecast · SST (°C)',data:makeSeries('sea_surface_temperature','forecast'),borderColor:'#e5a13b',pointRadius:0,tension:.12,spanGaps:false}
        ],{scales:{y:{title:{display:true,text:'Sea-surface temperature (°C)'}},x:{ticks:{maxTicksLimit:10}}}});
      }
      const grid=rows[0];
      const latestRun=rows.map(row=>row.source_run_at).filter(Boolean).sort().at(-1)||'unknown';
      const kinds=new Set(rows.map(row=>row.record_kind));
      status.textContent=rows.length.toLocaleString(languageLocale())+' stored hourly values · '+validTimes.length+' timestamps · '+
        (kinds.has('recent_model_archive')?'recent archive':'')+
        (kinds.has('recent_model_archive')&&kinds.has('forecast')?' + ':'')+
        (kinds.has('forecast')?'forecast':'')+
        ' · selected sea-grid '+Number(grid.latitude).toFixed(4)+', '+Number(grid.longitude).toFixed(4)+
        ' · retrieved '+(latestRun==='unknown'?'unknown':new Date(latestRun).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}))+' IST.';
    }catch(error){
      status.innerHTML='<span class="warning-text">Stored marine model series could not be loaded: '+escapeHTML(error?.message||String(error))+'</span>';
    }
  }

  async function loadOceanData() {
    if(!state.supabase){state.oceanError='Supabase is not configured';statusToast('Supabase is required for the official-source check. Marine data may still load.',true);}
    const params=new URLSearchParams({
      latitude:String(state.location.lat),longitude:String(state.location.lon),
      current:'wave_height,wave_direction,wave_period,wave_peak_period,wind_wave_height,wind_wave_direction,wind_wave_period,wind_wave_peak_period,swell_wave_height,swell_wave_direction,swell_wave_period,swell_wave_peak_period,sea_surface_temperature,ocean_current_velocity,ocean_current_direction',
      hourly:'wave_height,wave_direction,wave_period,wave_peak_period,wind_wave_height,wind_wave_direction,wind_wave_period,wind_wave_peak_period,swell_wave_height,swell_wave_direction,swell_wave_period,swell_wave_peak_period,secondary_swell_wave_height,secondary_swell_wave_direction,secondary_swell_wave_period,sea_surface_temperature,ocean_current_velocity,ocean_current_direction,sea_level_height_msl,invert_barometer_height',
      daily:'wave_height_max,wave_direction_dominant,wave_period_max,wind_wave_height_max,swell_wave_height_max,swell_wave_period_max',
      forecast_days:'7',timezone:'auto',cell_selection:'sea'
    });
    const jobs=[
      fetch('https://marine-api.open-meteo.com/v1/marine?'+params.toString(),{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('Marine API HTTP '+response.status);return response.json();}),
      state.supabase?state.supabase.functions.invoke('forecastra-ocean-intel',{body:{latitude:state.location.lat,longitude:state.location.lon}}).then(({data,error})=>{if(error)throw error;if(!data)throw new Error('Official ocean endpoint returned no data');return data;}):Promise.reject(new Error('Supabase not configured')),
      fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('USGS feed HTTP '+response.status);return response.json();})
    ];
    const results=await Promise.allSettled(jobs);
    if(results[0].status==='fulfilled'){state.ocean=results[0].value;state.oceanFetchedAt=new Date().toISOString();state.oceanError=null;}
    else{state.oceanError=results[0].reason?.message||'Marine source unavailable';state.ocean=null;}
    if(results[1].status==='fulfilled'){state.oceanOfficial=results[1].value;state.tsunamiCheck=results[1].value.tsunami||{status:'unverified'};}
    else{state.oceanOfficial=null;state.tsunamiCheck={status:'unverified',error:results[1].reason?.message||'Official endpoint unavailable'};}
    if(results[2].status==='fulfilled'){
      const features=results[2].value.features||[];
      const distance=(a,b,c,d)=>{const rad=x=>x*Math.PI/180,R=6371,dl=rad(c-a),dn=rad(d-b),h=Math.sin(dl/2)**2+Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h));};
      state.oceanQuakes=features.map(f=>({mag:f.properties?.mag,place:f.properties?.place,time:f.properties?.time,url:f.properties?.url,lon:f.geometry?.coordinates?.[0],lat:f.geometry?.coordinates?.[1]}))
        .filter(q=>Number.isFinite(q.lat)&&Number.isFinite(q.lon)&&q.time&&distance(state.location.lat,state.location.lon,q.lat,q.lon)<=1000)
        .sort((a,b)=>b.time-a.time).slice(0,8)
        .map(q=>({...q,distanceKm:Math.round(distance(state.location.lat,state.location.lon,q.lat,q.lon))}));
      state.oceanQuakesFetchedAt=new Date().toISOString();
    }else{state.oceanQuakes=[];state.oceanQuakesFetchedAt=null;}
    if(state.page==='Ocean & Tsunami'){renderPage();}
    if(!state.ocean&&state.oceanError)statusToast('Marine data unavailable: '+state.oceanError,true);
    if(!state.oceanOfficial)statusToast('INCOIS status could not be verified. Check the official bulletin.',true);
  }
  async function loadGlobalIntelligenceFeeds(force=false){
    if(state.globalFeedsLoading)return;
    if(!force&&state.globalFeedsFetchedAt&&Date.now()-state.globalFeedsFetchedAt<10*60*1000)return;
    state.globalFeedsLoading=true;
    await Promise.allSettled([loadMultiHazards(),loadCycloneIntel('current'),loadOfficialWarningsForNotifications()]);
    state.globalFeedsFetchedAt=Date.now();state.globalFeedsLoading=false;
    if(state.page==='Global Intelligence')renderPage();
  }


  function intelMapCreate(id, center, zoom) {
    const el=$(id);
    if(!el||!window.L){if(el)el.innerHTML='<div class="chart-empty-state">Interactive map unavailable because the map library did not load.</div>';return null;}
    const map=L.map(el,{scrollWheelZoom:false,preferCanvas:true}).setView(center,zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    state.intelMaps=state.intelMaps||[];state.intelMaps.push(map);window.setTimeout(()=>map.invalidateSize(),80);return map;
  }
  async function edgeFunctionErrorMessage(error,fallback='Request failed.') {
    try{
      const context=error?.context;
      if(context&&typeof context.clone==='function'){
        const payload=await context.clone().json().catch(()=>null);
        const detail=payload?.error||payload?.message;
        if(typeof detail==='string'&&detail.trim())return detail.trim().slice(0,300);
      }
    }catch(_){}
    return String(error?.message||fallback).slice(0,300);
  }

  async function callIntelligenceHub(action,extra={}) {
    if(!state.supabase?.functions?.invoke)throw new Error('Supabase is not connected in this browser.');
    const {data,error}=await state.supabase.functions.invoke('forecastra-intelligence-hub',{body:{action,...extra}});
    if(error)throw new Error(await edgeFunctionErrorMessage(error,'FORECASTRA intelligence request failed.'));
    if(data?.error)throw new Error(data.error);return data||{};
  }
  function intelNotice(text,kind=''){return '<div class="intel-note '+(kind?'intel-note-'+kind:'')+'">'+escapeHTML(text)+'</div>';}
  function forecastValidationPage(){
    return pageHeading('Forecast Validation Centre','Separate weather-forecast verification from flood-event model validation. Metrics are calculated only from matched, quality-accepted observations.','<button class="secondary-btn" id="refreshValidation">↻ Refresh validation</button>')+
    '<div id="validationStatus" class="info-strip">Checking matched forecasts and independent reference observations…</div><div id="validationMetrics"></div>'+
    '<div class="two-col" style="margin-top:14px"><section class="content-card"><h3>WEATHER FORECAST VERIFICATION</h3><p class="metric-foot">Temperature, rainfall and wind errors are grouped by reference provider. Bias is forecast minus observation. MAE and RMSE are shown only when samples exist.</p><div id="weatherValidationDetails" class="intel-list"></div></section><section class="content-card"><h3>FLOOD MODEL VALIDATION</h3><p class="metric-foot">Event detection scores need geolocated, independently labelled flood outcomes and predictions from both models on the same held-out events.</p><div id="hazardValidationDetails" class="intel-list"></div></section></div><div id="validationTables" style="margin-top:14px"></div>'+
    intelNotice('A weather-station match does not validate flood prediction. No flood accuracy, precision, recall, false-alarm rate or lead-time score is published until location-matched event labels and held-out model predictions exist.','warning');
  }
  function eventIntelligencePage(){
    return pageHeading('Event Intelligence','Inspect recent global hazard-event records from GDACS and USGS with source-by-source availability','<button class="secondary-btn" id="refreshEventIntelligence">↻ Refresh event feeds</button>')+
      '<div id="eventIntelligenceStatus" class="info-strip">Checking global event sources…</div><div id="eventIntelligenceMetrics"></div><div id="eventIntelligenceMap" class="intel-map intel-map-tall"></div><div id="eventIntelligenceSources" class="content-card" style="margin-top:14px"></div><div id="eventIntelligenceTable" style="margin-top:14px"></div>'+
      intelNotice('These are event-detection records, not an official Indian warning feed or a forecast. Event point geometry and source update times vary; no record returned does not establish that no hazard exists.','warning');
  }
  function weatherRadarPage(){
    return pageHeading('Weather Radar Intelligence','Explore recent radar imagery and its movement through past frames','<button class="secondary-btn" id="refreshWeatherRadar">↻ Refresh radar frames</button>')+
    '<div class="intel-toolbar"><label for="radarFrameSelect">PAST RADAR FRAME</label><select id="radarFrameSelect" class="intel-select"><option>Loading available frames…</option></select><span id="radarFrameTime" class="intel-muted">Frame time not loaded</span></div>'+
    '<div id="weatherRadarMap" class="intel-map intel-map-tall"></div><div id="weatherRadarStatus" class="info-strip">Connecting to radar imagery…</div>'+
    intelNotice('Radar imagery is visual context, not a rain-gauge measurement or a location-specific rainfall forecast. Only past frames are displayed; no future radar nowcast is implied.','warning');
  }
  function ensembleForecastPage(){
    return pageHeading('Ensemble Forecasting','Compare independent numerical weather-model runs at the selected coordinates','<button class="secondary-btn" id="refreshEnsemble">↻ Compare models</button>')+
    '<div id="ensembleStatus" class="info-strip">Requesting model output…</div><div id="ensembleMetrics" class="forecast-context-strip"></div>'+
    '<div class="two-col"><section class="content-card"><h3>HOURLY TEMPERATURE · °C</h3><div class="chart-box"><canvas id="ensembleTemperatureChart"></canvas></div></section><section class="content-card"><h3>HOURLY PRECIPITATION · mm</h3><div class="chart-box"><canvas id="ensembleRainChart"></canvas></div></section></div><div id="ensembleTable" style="margin-top:14px"></div>'+
    intelNotice('The spread between model outputs is a simple disagreement range, not a calibrated probability or statistical confidence interval. Models can share inputs and biases.','warning');
  }
  function weatherStationNetworkPage(){
    return pageHeading('Weather Station Network','Four fixed Tamil Nadu airport stations · station observations · forecast archives','<button class="secondary-btn" id="refreshStationNetwork">↻ Refresh station status</button>')+
    '<section class="content-card" style="margin-top:14px"><div class="api-diagnostics-head"><div><h3>TAMIL NADU LIVE METAR NETWORK</h3><p class="metric-foot">AviationWeather.gov fixed-station reports. Each station is checked independently; a missing report does not mean the station or area is hazard-free.</p></div><button class="secondary-btn" id="refreshLiveMetar">↻ Fetch all 4 stations</button></div><div id="liveMetarStatus" class="info-strip">Waiting for the station network check…</div><div id="liveMetarNetwork" class="metric-grid" style="margin-top:12px"></div><div id="liveMetarRaw" class="metric-foot"></div></section>'+
    '<div class="intel-status-row"><span class="status-pill warn" id="stationNetworkStatus">CHECKING</span><span class="intel-muted">NOAA GHCN-Daily is a delayed historical archive, not a live station feed.</span></div><div id="scienceReadinessMetrics"></div><div id="scienceReadinessNotice" class="content-card" style="margin-top:14px"></div><section class="content-card" style="margin-top:14px"><div class="intel-status-row"><span id="noaaRawQualityBadge" class="status-pill warn">RAW ARCHIVE</span><span id="noaaRawStationStatus" class="intel-muted">Raw NOAA report series are being checked.</span></div><div class="noaa-archive-chart-grid"><div class="content-card"><h3>TEMPERATURE · °C</h3><div class="chart-box"><canvas id="noaaTemperatureChart"></canvas></div></div><div class="content-card"><h3>WIND · m/s</h3><div class="chart-box"><canvas id="noaaWindChart"></canvas></div></div><div class="content-card"><h3>HUMIDITY · %</h3><div class="chart-box"><canvas id="noaaHumidityChart"></canvas></div></div></div></section>'+
    intelNotice('METAR reports are fixed-airport observations. They are not rainfall-gauge totals or full-city measurements. They remain separate from NOAA GHCN-Daily raw records and are used for forecast comparison only when station coordinates and forecast times match.','warning');
  }
    function floodMappingPage(){
    return pageHeading('Flood Inundation Mapping','Explore imported event records and district flood summaries; map only records with verified coordinates','<button class="secondary-btn" id="refreshFloodMap">↻ Refresh inventory</button>')+
    '<div id="floodMapStatus" class="info-strip">Loading historical flood inventory and district summaries…</div><div id="floodMapMetrics"></div><div id="floodEventMap" class="intel-map intel-map-tall"></div><div id="floodEventTable" style="margin-top:14px"></div>'+
    intelNotice('An event is mapped only when its source record contains verified latitude and longitude. Un-geocoded events and district aggregates remain tables; no location is invented. The page does not contain satellite-derived flood boundaries, live inundation or flood depth.','warning');
  }
  function landslideScreeningPage(){
    return pageHeading('Landslide Susceptibility Screening','Review rainfall context, terrain sample and ERA5-Land soil-moisture history before building a validated susceptibility model')+
    '<div id="landslideTerrainStatus" class="info-strip">Sampling a small local elevation grid…</div><div id="landslideTerrainMetrics"></div><div class="intel-evidence-grid"><section class="content-card"><h3>RAINFALL CONTEXT · NEXT 7 DAYS</h3><div class="chart-box"><canvas id="landslideRainChart"></canvas></div></section><section class="content-card"><h3>MODEL INPUT READINESS</h3><div class="intel-list"><div><strong>Rainfall forecast</strong><span>'+((state.weather?.daily?.precipitation_sum||[]).length?'Available · gridded forecast':'Not loaded')+'</span></div><div><strong>Terrain slope / aspect</strong><span>Not connected as a validated raster</span></div><div><strong>Soil moisture context</strong><span>ERA5-Land daily model estimates available; not in-situ probes</span></div><div><strong>Soil / geology</strong><span>Not connected or spatially matched</span></div><div><strong>Land cover / vegetation</strong><span>Needs provenance and spatial QC</span></div><div><strong>Historical landslide labels</strong><span>Not prepared as geocoded validation data</span></div></div></section></div>'+
    '<section class="content-card" style="margin-top:12px"><h3>RECENT SOIL-MOISTURE CONTEXT · ERA5-LAND</h3><div id="landslideSoilStatus" class="info-strip">Loading daily soil-moisture model context…</div><div class="chart-box"><canvas id="landslideSoilMoistureChart"></canvas></div><p class="data-note">Daily gridded model estimates at about 0.1° resolution near the selected location. They are not field soil probes, do not represent slope stability, and are not a landslide probability.</p></section>'+
    intelNotice('The local slope approximation is calculated from a small elevation grid and is not a susceptibility raster. No landslide probability is produced. A defensible model still needs validated terrain, geology, soil, land-cover, drainage and geocoded event labels.','warning');
  }

  function riverIntelligencePage(){
    return pageHeading('River Intelligence','Inspect source water-level reports around the selected location, including timestamps and quality-review metadata','<button class="secondary-btn" id="refreshRiverIntel">↻ Load nearby river records</button>')+
    '<div id="riverIntelStatus" class="info-strip">Loading nearby river records…</div><div id="riverIntelMetrics"></div><div class="content-card" style="margin-top:14px"><h3>RECORDED WATER LEVEL · METRES</h3><div class="chart-box"><canvas id="riverLevelChart"></canvas></div></div><div id="riverIntelTable" style="margin-top:14px"></div>'+
    intelNotice('Values are raw source records. They may include repeated runs, stale timestamps or review flags. No station-specific danger threshold is assumed and this page is not a river flood warning.','warning');
  }
  function multiHazardResearchPage(){
    return pageHeading('Multi-Hazard Interaction','Inspect the available weather, terrain, river, event and infrastructure evidence relevant to compound-hazard research','<button class="secondary-btn" id="refreshMultiHazard">↻ Refresh evidence</button>')+
    '<div id="multiHazardStatus" class="info-strip">Checking environmental datasets and global event sources…</div><div id="multiHazardMetrics"></div>'+
    '<div class="intel-cascade">'+[['01','Atmospheric forcing','Forecast rainfall, wind and temperature are gridded model outputs; station measurements remain a separate evidence stream.'],['02','Ground and catchment response','Terrain, geology, soil, land cover and antecedent wetness influence infiltration and runoff.'],['03','River and flood response','Imported water levels and historical flood events provide context, not a live inundation map or universal danger threshold.'],['04','Infrastructure exposure','Roads, bridges, waterways and drainage require spatial topology and condition data before impact modelling.'],['05','Compound impacts','Cascading pathways are hypotheses to test using aligned observations, explicit outcomes and held-out events.']].map(x=>'<article><span>'+x[0]+'</span><div><h3>'+x[1]+'</h3><p>'+x[2]+'</p></div></article>').join('')+'</div>'+
    '<div id="multiHazardEvidence" class="content-card" style="margin-top:14px"><h3>EVIDENCE AND MODEL READINESS</h3><div class="coverage">Live data readiness will appear after the database and event-source check.</div></div>'+
    intelNotice('No calibrated multi-hazard probability or cascading-impact forecast is active. This workspace assembles evidence and readiness; it does not claim to predict compound disaster outcomes.','warning');
  }
  function infrastructureIntelPage(){
    return pageHeading('Infrastructure Intelligence','Inspect tagged local roads, bridges, waterways, water bodies and the imported drainage inventory','<button class="secondary-btn" id="refreshInfrastructure">↻ Refresh local features</button>')+
    '<div id="infrastructureStatus" class="info-strip">Loading local infrastructure context…</div><div id="infrastructureMetrics"></div><div id="infrastructureMap" class="intel-map"></div><div id="infrastructureFeatureTable" style="margin-top:14px"></div>'+
    intelNotice('OpenStreetMap features provide mapped road/bridge context, not engineering condition inspections or capacity ratings. Waterway source vertices are not connected centre-lines. Drainage count is an inventory total; population exposure is not yet available.','warning');
  }
  function digitalTwinPage(){
    return pageHeading('Environmental Digital Twin','Explore a 2D spatial evidence view of nearby roads, bridges, waterways and water bodies around the selected location','<button class="secondary-btn" id="refreshDigitalTwin">↻ Refresh spatial context</button>')+
    '<div id="digitalTwinStatus" class="info-strip">Building local spatial preview…</div><div id="digitalTwinMap" class="intel-map intel-map-tall"></div><div id="digitalTwinMetrics"></div><div id="digitalTwinFeatureTable"></div>'+
    intelNotice('This is a 2D spatial context prototype, not an engineering-grade 3D digital twin. Road/bridge condition, building models, connected drainage topology and population exposure still require verified datasets.','warning');
  }
  function whatIfScenarioPage(){
    return pageHeading('What-If Scenario Laboratory','Test rainfall sensitivity and a simplified catchment runoff estimate with visible assumptions')+
    '<div class="scenario-lab"><section class="content-card"><h3>SCENARIO INPUTS</h3><label class="intel-field">Baseline event rainfall depth (mm)<input id="scenarioRainBase" type="number" min="0" max="1000" step="0.1" value="50"></label><label class="intel-field">Hypothetical rainfall change (%)<input id="scenarioRainChange" type="number" min="-100" max="500" step="1" value="20"></label><label class="intel-field">Event duration (hours)<input id="scenarioDurationHours" type="number" min="0.1" max="168" step="0.1" value="3"></label><label class="intel-field">Catchment area (hectares)<input id="scenarioAreaHa" type="number" min="0.1" max="100000" step="0.1" value="10"></label><label class="intel-field">Runoff coefficient C (assumption)<input id="scenarioRunoffC" type="number" min="0.05" max="1" step="0.05" value="0.5"></label><label class="intel-field">Scenario label<input id="scenarioLabel" type="text" maxlength="80" value="Illustrative rainfall sensitivity"></label><button class="primary-btn" id="runRainScenario" type="button">Calculate scenario</button></section><section class="content-card"><h3>SCENARIO OUTPUT</h3><div id="scenarioResult" class="scenario-result"><span>ILLUSTRATIVE RUNOFF</span><strong>Not calculated</strong><p>Enter rainfall, duration, catchment area and runoff coefficient.</p></div></section></div>'+
    intelNotice('The Rational Method estimate uses Q = 0.00278 × C × I × A, where I is average rainfall intensity in mm/hour and A is hectares. This is an illustrative screening calculation, not a calibrated catchment, flood-depth, drainage-capacity or safety model. The runoff coefficient must be justified for the catchment.','warning');
  }
  function interactiveTimelinePage(){
    return pageHeading('Interactive Environmental Timeline','Explore the stored daily Chennai reference-point weather record grouped into monthly series','<button class="secondary-btn" id="refreshIntelTimeline">↻ Refresh timeline</button>')+
    '<div id="intelTimelineStatus" class="info-strip">Loading stored daily observations…</div><div class="two-col"><section class="content-card"><h3>MONTHLY MEAN TEMPERATURE · °C</h3><div class="chart-box"><canvas id="timelineTempChart"></canvas></div></section><section class="content-card"><h3>MONTHLY PRECIPITATION TOTAL · mm</h3><div class="chart-box"><canvas id="timelineRainChart"></canvas></div></section></div>'+
    intelNotice('This is the stored NASA POWER Chennai reference-point series. It is gridded historical weather data, not global coverage or a direct station record. The 1981–2026 series provides a multi-decade view of historical weather conditions at this reference point.');
  }
  function scientificReportsPage(){
    return pageHeading('Scientific Reports','Create a dated evidence snapshot with source, method, missing-data and validation details')+
    '<div id="scientificReportStatus" class="info-strip">Loading evidence counts for this report…</div><div id="scientificReportMetrics"></div><div class="two-col"><section class="content-card"><h3>REPORT CONTENT</h3><div class="intel-list"><div><strong>Selected location</strong><span>'+escapeHTML(state.location.name)+' · '+state.location.lat.toFixed(4)+', '+state.location.lon.toFixed(4)+'</span></div><div><strong>Forecast context</strong><span>Selected-location forecast if loaded</span></div><div><strong>Evidence quality</strong><span>Source status and missing-data notes</span></div><div><strong>Research limitations</strong><span>Modelled vs observed values, QC and validation coverage</span></div></div><div class="report-actions" style="margin-top:16px"><button class="primary-btn" id="exportJson">Export JSON report</button><button class="secondary-btn" id="printReport">Print / Save as PDF</button></div></section><section class="content-card"><h3>REPORT STANDARD</h3><ul class="intel-bullets"><li>Include provider, retrieval time, valid time and units.</li><li>Describe transformations and aggregation methods.</li><li>Show missing records and incomplete quality flags.</li><li>Separate official bulletins from experimental outputs.</li><li>Never present an unvalidated model output as an official forecast.</li></ul></section></div>';
  }

  async function loadEventIntelligence(){
    const status=$('eventIntelligenceStatus'),metrics=$('eventIntelligenceMetrics'),sources=$('eventIntelligenceSources'),table=$('eventIntelligenceTable');
    if(!status)return;
    if(!state.supabase?.functions?.invoke){status.textContent='Supabase is not connected; global event feeds cannot be requested.';return;}
    status.textContent='Requesting the current 30-day global event register…';
    try{
      const {data,error}=await state.supabase.functions.invoke('forecastra-multihazard',{body:{mode:'current'}});
      if(error)throw new Error(await edgeFunctionErrorMessage(error,'Global event request failed.'));
      if(data?.error)throw new Error(data.error);
      state.eventIntelData=data;
      const records=Array.isArray(data.records)?data.records:[],feed=Array.isArray(data.sources)?data.sources:[];
      const byHazard=data.summary?.byHazard||{};
      metrics.innerHTML='<div class="metric-grid">'+metric('EVENT RECORDS',records.length,'','Selected 30-day window')+metric('SOURCES RETURNED',feed.filter(x=>x.ok).length+'/'+feed.length,'','Source retrieval checks')+metric('EARTHQUAKES',byHazard.Earthquake||0,'','USGS event records')+metric('FLOOD EVENTS',byHazard.Flood||0,'','GDACS event records')+'</div>';
      const map=intelMapCreate('eventIntelligenceMap',[20,78],4);
      if(map){
        records.forEach(record=>{
          const geometry=record.geometry;
          if(!geometry||!Number.isFinite(Number(geometry.lat))||!Number.isFinite(Number(geometry.lon)))return;
          L.circleMarker([Number(geometry.lat),Number(geometry.lon)],{radius:5,color:'#39b9db',weight:1,fillOpacity:.75})
            .addTo(map).bindPopup('<strong>'+escapeHTML(record.title||record.hazard||'Event')+'</strong><br>'+escapeHTML(record.source||'Source unavailable')+'<br>'+escapeHTML(record.area||'Area not supplied'));
        });
      }
      sources.innerHTML='<h3>FEED CONNECTIVITY</h3><div class="intel-list">'+feed.map(source=>'<div><strong>'+escapeHTML(source.name)+'</strong><span>'+(source.ok?'Retrieved successfully':'Unavailable')+(source.error?' · '+escapeHTML(source.error):'')+'</span></div>').join('')+'</div>';
      const rows=records.slice(0,100).map(record=>'<tr><td>'+escapeHTML(record.title||record.hazard||'Event')+'</td><td>'+escapeHTML(record.hazard||'—')+'</td><td>'+escapeHTML(record.source||'—')+'</td><td>'+escapeHTML(record.severity||'Not supplied')+'</td><td>'+escapeHTML(record.area||'Not supplied')+'</td><td>'+(record.issuedAt?escapeHTML(new Date(record.issuedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})):'Not supplied')+'</td><td><a class="text-link" href="'+escapeHTML(record.url||'https://www.gdacs.org/')+'" target="_blank" rel="noopener noreferrer">Source ↗</a></td></tr>').join('');
      table.innerHTML='<section class="content-card"><h3>EVENT REGISTER · FIRST 100</h3><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>EVENT</th><th>HAZARD</th><th>SOURCE</th><th>SEVERITY</th><th>AREA</th><th>TIME · IST</th><th>LINK</th></tr></thead><tbody>'+(rows||'<tr><td colspan="7" class="empty-cell">No records returned in this window. This is not an all-clear.</td></tr>')+'</tbody></table></div></section>';
      status.textContent='Event register retrieved '+(data.from||'')+' to '+(data.to||'')+' · '+(data.persistence?.status==='saved'?(data.persistence.saved+' records archived in Supabase'):'archive status: '+(data.persistence?.status||'not reported'))+' · checked '+new Date(data.fetchedAt||Date.now()).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST.';
    }catch(error){status.innerHTML='<span class="warning-text">Event intelligence unavailable: '+escapeHTML(error?.message||String(error))+'</span>';}
  }

  async function loadWeatherRadar(){
    const status=$('weatherRadarStatus'),select=$('radarFrameSelect'),time=$('radarFrameTime');
    const refresh=$('refreshWeatherRadar');
    if(!status||!select)return;
    if(refresh){refresh.disabled=true;refresh.textContent='Checking radar…';}
    status.textContent='Retrieving the latest past radar frames…';
    const validHost=value=>{
      const candidate=String(value||'').replace(/\/+$/,'');
      try{
        const parsed=new URL(candidate);
        return parsed.protocol==='https:'&&/(^|\.)rainviewer\.com$/i.test(parsed.hostname)?candidate:null;
      }catch{return null;}
    };
    const normalizeFrames=items=>(Array.isArray(items)?items:[]).map(frame=>{
      const timestamp=Number(frame?.time);
      const path=String(frame?.path||'').trim().replace(/\/+$/,'');
      return Number.isFinite(timestamp)&&timestamp>0&&/^\/v\d+\/radar\/[a-z0-9_-]{4,80}$/i.test(path)
        ?{...frame,time:timestamp,path}:null;
    }).filter(Boolean).sort((a,b)=>a.time-b.time).slice(-48);
    try{
      if(!state.supabase?.functions?.invoke)throw new Error('Supabase is not connected.');
      let payload=null,liveError=null,host=null,usableFrames=[];
      try{
        const response=await state.supabase.functions.invoke('forecastra-research-cache',{body:{action:'radar'}});
        if(response.error)throw new Error(response.error.message||'Radar service request failed.');
        if(response.data?.error)throw new Error(response.data.error);
        payload=response.data||{};
        host=validHost(payload.host);
        usableFrames=normalizeFrames(payload?.radar?.past);
      }catch(error){
        liveError=error?.message||'Live RainViewer request failed.';
      }
      let usedArchive=false;
      if(!usableFrames.length||!host){
        try{
          const cutoff=new Date(Date.now()-110*60*1000).toISOString();
          const {data:rows,error}=await state.supabase.from('weather_radar_frames')
            .select('frame_time,tile_host,tile_path,fetched_at')
            .eq('provider','RainViewer').eq('frame_kind','past')
            .gte('fetched_at',cutoff)
            .order('frame_time',{ascending:true}).limit(48);
          if(error)throw error;
          const archivedHost=validHost(rows?.[rows.length-1]?.tile_host||rows?.[0]?.tile_host);
          const archivedFrames=normalizeFrames((rows||[]).map(row=>({
            time:Math.floor(new Date(row.frame_time).getTime()/1000),
            path:row.tile_path,
            fetchedAt:row.fetched_at
          })));
          if(!archivedHost||!archivedFrames.length)throw new Error('No recent usable radar frames exist in the Supabase archive.');
          if(!host)host=archivedHost;
          if(!usableFrames.length)usableFrames=archivedFrames;
          usedArchive=true;
        }catch(archiveError){
          const detail=archiveError?.message||'Archive fallback failed.';
          throw new Error((liveError?'Live feed: '+liveError+'. ':'')+'Archive fallback: '+detail);
        }
      }
      if(!host||!usableFrames.length)throw new Error('RainViewer returned no usable past radar frames.');
      state.radarFrames=usableFrames;
      const newest=usableFrames.length-1;
      select.innerHTML=usableFrames.map((frame,index)=>
        '<option value="'+index+'" '+(index===newest?'selected':'')+'>'+
        escapeHTML(new Date(frame.time*1000).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}))+' IST</option>'
      ).join('');
      if(state.radarOverlay){try{state.radarOverlay.remove();}catch(_){}state.radarOverlay=null;}
      const map=intelMapCreate('weatherRadarMap',[state.location.lat,state.location.lon],6);
      if(!map)throw new Error('The radar map could not be created because the map library is unavailable.');
      const apply=()=>{
        const frame=state.radarFrames[Number(select.value)];
        if(!frame)return;
        if(state.radarOverlay){try{map.removeLayer(state.radarOverlay);}catch(_){}state.radarOverlay=null;}
        let tilesLoaded=0,tilesFailed=0;
        const overlay=L.tileLayer(host+frame.path+'/256/{z}/{x}/{y}/2/1_1.png',{
          tileSize:256,opacity:.84,minZoom:0,maxNativeZoom:7,maxZoom:10,
          updateWhenIdle:true,keepBuffer:2,
          attribution:'Weather data by <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">RainViewer</a>'
        });
        overlay.on('tileload',()=>{
          if(state.radarOverlay!==overlay)return;
          tilesLoaded++;
          if(status&&tilesLoaded===1)status.textContent='Radar image tiles are loading over the street map…';
        });
        overlay.on('tileerror',()=>{
          if(state.radarOverlay!==overlay)return;
          tilesFailed++;
        });
        overlay.on('load',()=>{
          if(state.radarOverlay!==overlay)return;
          if(tilesLoaded>0&&tilesFailed===0){
            status.textContent=(usedArchive?'Archived radar imagery loaded':'Live radar imagery loaded')+' · '+tilesLoaded+' map tiles · '+new Date(frame.time*1000).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST.';
          }else if(tilesLoaded>0){
            status.textContent='Partial radar image · '+tilesLoaded+' tiles loaded and '+tilesFailed+' failed. Coverage may be incomplete.';
          }else if(tilesFailed>0){
            status.textContent='The frame exists, but RainViewer did not return usable image tiles for this map view. This is not evidence of clear weather.';
          }else{
            status.textContent='No radar tiles were returned for this map view. Radar coverage may be unavailable here; this is not an all-clear.';
          }
        });
        overlay.addTo(map);
        state.radarOverlay=overlay;
        window.requestAnimationFrame(()=>map.invalidateSize({pan:false,debounceMoveend:true}));
        if(time)time.textContent=new Date(frame.time*1000).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
        status.textContent=(usedArchive?'Using the recent Supabase radar-frame archive':'Frame selected')+' · requesting image tiles…';
      };
      select.addEventListener('change',apply);
      apply();
    }catch(error){
      if(state.radarOverlay){try{state.radarOverlay.remove();}catch(_){}state.radarOverlay=null;}
      status.innerHTML='<span class="warning-text">Radar imagery unavailable: '+escapeHTML(error?.message||String(error))+'</span>';
    }finally{
      if(refresh){refresh.disabled=false;refresh.textContent='↻ Refresh radar frames';}
    }
  }
  async function loadEnsembleModels(){
    const status=$('ensembleStatus'),metrics=$('ensembleMetrics'),table=$('ensembleTable');
    if(!status)return;
    status.textContent='Requesting ensemble-member output for '+state.location.name+'…';
    const models=[
      {id:'ecmwf_ifs025_ensemble',name:'ECMWF IFS Ensemble'},
      {id:'ncep_gefs025',name:'NCEP GEFS 0.25°'},
      {id:'dwd_icon_global_eps',name:'DWD ICON Global EPS'}
    ];
    try{
      if(!state.supabase?.functions?.invoke)throw new Error('Supabase is not connected; ensemble results cannot be archived.');
      const {data:archive,error:archiveError}=await state.supabase.functions.invoke('forecastra-research-cache',{
        body:{action:'ensemble',lat:state.location.lat,lon:state.location.lon,locationName:state.location.name}
      });
      if(archiveError)throw new Error(await edgeFunctionErrorMessage(archiveError,'Ensemble archive request failed.'));
      if(archive?.error)throw new Error(archive.error);
      const success=Array.isArray(archive?.models)?archive.models:[];
      const failures=Array.isArray(archive?.failures)?archive.failures:[];
      state.ensembleData=success;
      if(!success.length){
        status.innerHTML='<span class="warning-text">No ensemble model returned usable member output. '+escapeHTML(failures.join(' · ')||'The provider returned no usable hourly members.')+'</span>';
        if(metrics)metrics.innerHTML='';
        if(table)table.innerHTML='<section class="content-card"><h3>MODEL AVAILABILITY</h3><p>No model produced a usable ensemble series. Try refreshing later; unavailable output is not replaced with invented values.</p></section>';
        chart('ensembleTemperatureChart','line',[],[]);
        chart('ensembleRainChart','line',[],[]);
        return;
      }
      const times=success[0]?.payload?.hourly?.time;
      if(!Array.isArray(times)||!times.length)throw new Error('The ensemble response did not include a valid hourly time axis.');
      const makeSeries=field=>success.map(model=>({
        label:model.name+' · member mean',
        data:(Array.isArray(model[field])?model[field]:[]).map(point=>point?.mean??null),
        borderWidth:2,
        pointRadius:0,
        tension:.15
      }));
      chart('ensembleTemperatureChart','line',times.map(value=>String(value).slice(5,16)),makeSeries('temperature'),{
        scales:{y:{title:{display:true,text:'Temperature (°C)'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8}}}
      });
      chart('ensembleRainChart','line',times.map(value=>String(value).slice(5,16)),makeSeries('precipitation'),{
        scales:{y:{beginAtZero:true,title:{display:true,text:'Precipitation (mm/hour)'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8}}}
      });
      const spread=success.flatMap(model=>(Array.isArray(model.temperature)?model.temperature:[]).map(point=>point?.p90!==null&&point?.p10!==null&&point?.p90!==undefined&&point?.p10!==undefined?point.p90-point.p10:null)).filter(Number.isFinite);
      const averageSpread=spread.length?spread.reduce((total,value)=>total+value,0)/spread.length:null;
      const totalMembers=success.reduce((total,model)=>total+Number(model.members?.temperature||0),0);
      if(metrics)metrics.innerHTML='<div><span>MODELS RETURNED</span><strong>'+success.length+' / '+models.length+'</strong></div><div><span>LOCATION</span><strong>'+escapeHTML(state.location.name)+'</strong></div><div><span>TEMPERATURE MEMBERS</span><strong>'+totalMembers+'</strong></div><div><span>MEAN WITHIN-MODEL P10–P90 SPREAD</span><strong>'+(averageSpread===null?'Not available':averageSpread.toFixed(2)+' °C')+'</strong></div>';
      if(table)table.innerHTML='<section class="content-card"><h3>ENSEMBLE MEMBER COVERAGE</h3><div class="intel-list">'+models.map(model=>{
        const returned=success.find(item=>item.id===model.id);
        const failure=failures.find(item=>item.startsWith(model.name));
        return '<div><strong>'+escapeHTML(model.name)+'</strong><span>'+(returned?'Temperature '+(returned.members?.temperature||0)+' · precipitation '+(returned.members?.precipitation||0)+' · wind '+(returned.members?.wind||0)+' members':escapeHTML(failure||'Unavailable'))+'</span></div>';
      }).join('')+'</div></section>';
      status.textContent='Retrieved '+success.length+' of '+models.length+' ensemble-model feeds · '+(archive?.persistence?.modelsSaved||0)+' model runs archived in Supabase · '+new Date(archive?.retrievedAt||Date.now()).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST.'+(failures.length?' Some feeds were unavailable.':'');
    }catch(error){
      state.ensembleData=[];
      status.innerHTML='<span class="warning-text">Ensemble request failed: '+escapeHTML(error?.message||String(error))+'</span>';
      if(metrics)metrics.innerHTML='';
      if(table)table.innerHTML='<section class="content-card"><h3>ENSEMBLE DATA UNAVAILABLE</h3><p>No current model series was returned. A failed request is not interpreted as a zero forecast.</p></section>';
      chart('ensembleTemperatureChart','line',[],[]);
      chart('ensembleRainChart','line',[],[]);
    }
  }

  async function loadLiveMetar(){
    const status=$('liveMetarStatus'),grid=$('liveMetarNetwork'),raw=$('liveMetarRaw');
    if(!status||!grid)return;
    if(!state.supabase?.functions?.invoke){
      status.textContent='Supabase is not connected; station METAR retrieval is unavailable.';
      grid.innerHTML='';
      return;
    }
    const stations=[
      {id:'VOMM',name:'Chennai International Airport'},
      {id:'VOCB',name:'Coimbatore International Airport'},
      {id:'VOMD',name:'Madurai Airport'},
      {id:'VOTR',name:'Tiruchirappalli International Airport'}
    ];
    status.textContent='Checking four fixed airport stations independently…';
    grid.innerHTML=stations.map(station=>'<article class="content-card"><h3>'+escapeHTML(station.name)+'</h3><p class="metric-foot">Station '+station.id+' · checking…</p></article>').join('');
    const results=await Promise.all(stations.map(async station=>{
      try{
        const {data,error}=await state.supabase.functions.invoke('forecastra-live-metar',{body:{action:'latest',stationId:station.id}});
        if(error)throw new Error(await edgeFunctionErrorMessage(error,'Station '+station.id+' request failed.'));
        if(data?.error)throw new Error(data.error);
        return {station,data,error:null};
      }catch(error){
        return {station,data:null,error:error?.message||String(error)};
      }
    }));
    state.liveMetarNetwork=results;
    state.liveMetar=results.find(item=>item.station.id==='VOMM')?.data||null;
    const currentReports=results.filter(item=>item.data?.report&&!item.data?.stale).length;
    const staleReports=results.filter(item=>item.data?.report&&item.data?.stale).length;
    status.textContent=responding+' / '+stations.length+' station endpoints responded · '+currentReports+' fresh reports'+(staleReports?' · '+staleReports+' stored stale report(s)':'')+' · checked '+new Date().toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST.';
    grid.innerHTML=results.map(item=>{
      const station=item.station,report=item.data?.report,isStale=item.data?.stale===true;
      if(item.error)return '<article class="content-card"><div class="intel-status-row"><h3>'+escapeHTML(station.name)+'</h3><span class="status-pill off">UNAVAILABLE</span></div><p class="metric-foot">Station '+station.id+'</p><p class="warning-text">'+escapeHTML(item.error)+'</p></article>';
      if(!report)return '<article class="content-card"><div class="intel-status-row"><h3>'+escapeHTML(station.name)+'</h3><span class="status-pill warn">NO RECENT REPORT</span></div><p class="metric-foot">Station '+station.id+' · endpoint responded</p><p class="metric-foot">'+escapeHTML(item.data?.note||'No report was returned in the provider time window. This is not an all-clear.')+'</p></article>';
      const observed=report.observedAt?new Date(report.observedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Time not supplied';
      return '<article class="content-card"><div class="intel-status-row"><h3>'+escapeHTML(station.name)+'</h3><span class="status-pill '+(isStale?'warn':'')+'">'+(isStale?'STORED · STALE':escapeHTML(station.id))+'</span></div>'+
        '<div class="metric-grid">'+
        '<div><span class="metric-label">AIR TEMPERATURE</span><strong>'+escapeHTML(num(report.temperatureC))+' °C</strong></div>'+
        '<div><span class="metric-label">WIND SPEED</span><strong>'+escapeHTML(num(report.windSpeedKph))+' km/h</strong></div>'+
        '<div><span class="metric-label">DEW POINT</span><strong>'+escapeHTML(num(report.dewpointC))+' °C</strong></div>'+
        '<div><span class="metric-label">VISIBILITY</span><strong>'+escapeHTML(num(report.visibilityKm))+' km</strong></div></div>'+
        '<p class="metric-foot">Observed '+escapeHTML(observed)+' IST · '+(item.data?.freshnessMinutes!=null?escapeHTML(String(item.data.freshnessMinutes))+' min old':'age not supplied')+'</p>'+
        (isStale?'<p class="warning-text">'+escapeHTML(item.data?.warning||'This is a stored observation, not a current live report.')+'</p>':'')+
        '<p class="metric-foot">Source: AviationWeather.gov METAR · '+(item.data?.stored?'stored':'not stored')+' · Temperature/wind comparisons require matching archived forecast times.</p></article>';
    }).join('');
    if(raw)raw.textContent='Station reports are point observations at airport locations, not representative measurements for every neighbourhood. METAR does not provide a measured precipitation total in this integration.';
  }

  async function loadFloodMapping(){
    const status=$('floodMapStatus'),metrics=$('floodMapMetrics'),table=$('floodEventTable');if(!status)return;
    status.textContent='Retrieving geocoded events, un-geocoded inventory rows and district summaries…';
    try{
      const data=await callIntelligenceHub('flood');state.floodIntelData=data;
      const events=data.events||[],unlocated=data.ungeocodedEvents||[],area=data.districtArea||[],impact=data.districtImpact||[];
      metrics.innerHTML='<div class="metric-grid">'+metric('GEOCODED EVENTS',data.geocodedCount??events.length,'','Only these records may appear as map markers')+metric('UN-GEOCODED EVENTS',data.ungeocodedCount??unlocated.length,'','Coordinates not present in imported row')+metric('DISTRICT AREA ROWS',area.length,'','Historical imported summaries')+metric('DISTRICT IMPACT ROWS',impact.length,'','Historical imported summaries')+'</div>';
      const map=intelMapCreate('floodEventMap',[20,78],4);
      if(map){
        events.forEach(event=>{
          const lat=Number(event.latitude),lon=Number(event.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          L.circleMarker([lat,lon],{radius:5,color:'#e5a13b',weight:1,fillOpacity:.75}).addTo(map)
            .bindPopup('<strong>'+escapeHTML(event.location||event.districts||'Historical event')+'</strong><br>'+escapeHTML(event.state||'')+'<br>'+escapeHTML(event.start_date||'Date unavailable')+'<br>'+escapeHTML(event.main_cause||'Cause not supplied'));
        });
        const points=events.filter(event=>Number.isFinite(Number(event.latitude))&&Number.isFinite(Number(event.longitude))).map(event=>[Number(event.latitude),Number(event.longitude)]);
        if(points.length)map.fitBounds(points,{padding:[24,24],maxZoom:6});
      }
      const eventRows=unlocated.slice(0,100).map(event=>'<tr><td>'+escapeHTML(event.location||event.districts||'Unspecified')+'</td><td>'+escapeHTML(event.state||'—')+'</td><td>'+escapeHTML(event.start_date||'—')+'</td><td>'+escapeHTML(event.main_cause||'—')+'</td><td>'+escapeHTML(event.severity||'Not supplied')+'</td><td>'+escapeHTML(event.event_source||'—')+'</td></tr>').join('');
      const areaRows=area.slice(0,100).map(row=>'<tr><td>'+escapeHTML(row.Dist_Name||'—')+'</td><td>'+escapeHTML(row.Corrected_Percent_Flooded_Area??row.Percent_Flooded_Area??'—')+'</td><td>'+escapeHTML(row.Permanant_Water??'—')+'</td><td>'+escapeHTML(row.import_source||'—')+'</td></tr>').join('');
      const impactRows=impact.slice(0,100).map(row=>'<tr><td>'+escapeHTML(row.Dist_Name||'—')+'</td><td>'+escapeHTML(row.Population??'—')+'</td><td>'+escapeHTML(row.Human_fatality??'—')+'</td><td>'+escapeHTML(row.Human_injured??'—')+'</td><td>'+escapeHTML(row.Mean_Flood_Duration??'—')+'</td></tr>').join('');
      table.innerHTML='<section class="content-card"><h3>HISTORICAL FLOOD INVENTORY · UN-GEOCODED ROWS</h3><p class="metric-foot">First 100 of '+Number(data.ungeocodedCount||unlocated.length).toLocaleString(languageLocale())+' records. A table row is not assigned a map location when coordinates are missing.</p><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>LOCATION</th><th>STATE</th><th>START</th><th>CAUSE</th><th>SEVERITY</th><th>SOURCE</th></tr></thead><tbody>'+(eventRows||'<tr><td colspan="6" class="empty-cell">No un-geocoded records were returned.</td></tr>')+'</tbody></table></div></section><div class="two-col" style="margin-top:14px"><section class="content-card"><h3>DISTRICT FLOODED-AREA SUMMARIES</h3><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>DISTRICT</th><th>AREA %</th><th>PERMANENT WATER</th><th>SOURCE</th></tr></thead><tbody>'+areaRows+'</tbody></table></div></section><section class="content-card"><h3>DISTRICT IMPACT SUMMARIES</h3><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>DISTRICT</th><th>POPULATION</th><th>FATALITIES</th><th>INJURED</th><th>MEAN DURATION</th></tr></thead><tbody>'+impactRows+'</tbody></table></div></section></div>';
      status.textContent=(data.note||'Historical flood inventory loaded.')+' · '+Number(data.inventoryCount||unlocated.length+events.length).toLocaleString(languageLocale())+' inventory records.';
    }catch(error){console.error('Flood evidence load failed',error);status.innerHTML='<span class="warning-text">Historical flood records could not load right now. Please try again in a moment.</span> <button class="small-btn" type="button" onclick="document.getElementById(\'refreshFloodMap\')?.click()">↻ Retry</button>';}
  }
  async function loadRiverIntelligence(){
    const status=$('riverIntelStatus'),metrics=$('riverIntelMetrics'),table=$('riverIntelTable');if(!status)return;status.textContent='Retrieving source records around the selected coordinates…';
    try{
      const data=await callIntelligenceHub('river',{lat:state.location.lat,lon:state.location.lon});state.riverIntelData=data;const rows=data.records||[];
      const dischargeMissing=rows.filter(r=>String(r.quality_review_flags||'').includes('discharge_not_available')).length;
      const sameLevelSequences=rows.filter(r=>String(r.quality_review_flags||'').includes('same_level_run_24plus_records_review')).length;
      metrics.innerHTML='<div class="metric-grid">'+metric('RECORDS RETURNED',rows.length,'','Within ±1.25° bounding box')+metric('WITH WATER LEVEL',rows.filter(r=>Number.isFinite(Number(r.water_level_m))).length,'','Numeric source levels')+metric('DISCHARGE NOT SUPPLIED',dischargeMissing,'','No discharge value in source record')+metric('SAME-LEVEL SEQUENCE REVIEW',sameLevelSequences,'','Same reported level across 24+ consecutive reads')+'</div>'+
        '<div class="info-strip warning-strip">Quality note: a same-level sequence flag describes a reported level that stayed unchanged across consecutive records; it does not mean duplicate station/timestamp rows. These rows do not include discharge measurements and are not a validated flow or flood-danger threshold network.</div>';
      const ordered=[...rows].reverse().filter(r=>r.observed_at_local&&Number.isFinite(Number(r.water_level_m))).slice(-80);
      if(ordered.length)chart('riverLevelChart','line',ordered.map(r=>String(r.observed_at_local).slice(0,16)),[{label:'Raw source water level (m)',data:ordered.map(r=>Number(r.water_level_m)),borderWidth:2,pointRadius:1,tension:0}],{scales:{y:{title:{display:true,text:'Source water level (m)'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8}}}});
      else $('riverLevelChart')?.parentElement?.insertAdjacentHTML('beforeend','<div class="chart-empty-state">No complete numeric water-level series exists for this location.</div>');
      table.innerHTML='<section class="content-card"><h3>RAW RIVER RECORDS · FIRST 50</h3><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>STATION / RIVER</th><th>DISTRICT</th><th>OBSERVED AT</th><th>LEVEL · m</th><th>SOURCE FLAGS</th></tr></thead><tbody>'+rows.slice(0,50).map(r=>'<tr><td>'+escapeHTML(r.station||r.river||'Unspecified')+'</td><td>'+escapeHTML(r.district||'—')+'</td><td>'+escapeHTML(r.observed_at_local||'—')+'</td><td>'+escapeHTML(r.water_level_m??'—')+'</td><td>'+escapeHTML(r.quality_review_flags||'None supplied')+(Number(r.repeated_run_records||0)>0?' · same-level sequence length: '+escapeHTML(r.repeated_run_records)+' consecutive records (review)':'')+'</td></tr>').join('')+'</tbody></table></div></section>';
      status.textContent=(data.note||'Raw source records loaded')+' · '+rows.length+' returned.';
    }catch(error){status.innerHTML='<span class="warning-text">River data unavailable: '+escapeHTML(error?.message||String(error))+'</span>';}
  }
  async function loadInfrastructureIntel(mapId='infrastructureMap',statusId='infrastructureStatus',metricsId='infrastructureMetrics',tableId='infrastructureFeatureTable'){
    const status=$(statusId);if(!status)return;
    status.textContent='Retrieving OpenStreetMap roads/bridges and imported hydrographic context…';
    try{
      const data=await callIntelligenceHub('infrastructure',{lat:state.location.lat,lon:state.location.lon});
      state.infrastructureIntelData=data;
      const ways=data.waterways||[],bodies=data.waterBodies||[],osm=data.osmFeatures||[];
      const roads=osm.filter(item=>!item.bridge||String(item.bridge).toLowerCase()==='no');
      const bridges=osm.filter(item=>item.bridge&&String(item.bridge).toLowerCase()!=='no');
      const map=intelMapCreate(mapId,[state.location.lat,state.location.lon],12);
      if(map){
        L.marker([state.location.lat,state.location.lon]).addTo(map).bindPopup('Selected FORECASTRA location');
        const waterwayLayer=L.featureGroup();
        const waterBodyLayer=L.featureGroup();
        const roadLayer=L.featureGroup();
        const bridgeLayer=L.featureGroup();
        ways.forEach(point=>{
          const lat=Number(point.latitude),lon=Number(point.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          L.circleMarker([lat,lon],{radius:4,color:'#31b9dc',weight:1,fillOpacity:.82})
            .bindPopup(escapeHTML(point.name||point.waterway_type||'Waterway source vertex')).addTo(waterwayLayer);
        });
        bodies.forEach(point=>{
          const lat=Number(point.latitude),lon=Number(point.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          L.circleMarker([lat,lon],{radius:5,color:'#40c79a',weight:1,fillOpacity:.78})
            .bindPopup(escapeHTML(point.name||point.water||point.natural||'Water-body source vertex')).addTo(waterBodyLayer);
        });
        roads.forEach(feature=>{
          const lat=Number(feature.latitude),lon=Number(feature.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          L.circleMarker([lat,lon],{radius:4,color:'#b78be8',weight:1,fillOpacity:.8})
            .bindPopup('<strong>'+escapeHTML(feature.name||feature.highway||'Road feature')+'</strong><br>OSM way '+escapeHTML(feature.osmId)+'<br>Surface: '+escapeHTML(feature.surface||'not tagged')+' · Lanes: '+escapeHTML(feature.lanes||'not tagged'))
            .addTo(roadLayer);
        });
        bridges.forEach(feature=>{
          const lat=Number(feature.latitude),lon=Number(feature.longitude);
          if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
          L.circleMarker([lat,lon],{radius:6,color:'#e6a44d',weight:2,fillOpacity:.82})
            .bindPopup('<strong>'+escapeHTML(feature.name||'Bridge feature')+'</strong><br>OSM way '+escapeHTML(feature.osmId)+'<br>Bridge tag: '+escapeHTML(feature.bridge||'yes')+' · road class: '+escapeHTML(feature.highway||'not tagged'))
            .addTo(bridgeLayer);
        });
        [waterwayLayer,waterBodyLayer,roadLayer,bridgeLayer].forEach(layer=>layer.addTo(map));
        L.control.layers(null,{
          'Waterway vertices':waterwayLayer,
          'Water-body vertices':waterBodyLayer,
          'OSM road features':roadLayer,
          'OSM bridge-tagged features':bridgeLayer
        },{collapsed:false,position:'topright'}).addTo(map);
      }
      const metrics=$(metricsId);
      if(metrics)metrics.innerHTML='<div class="metric-grid">'+
        metric('WATERWAY VERTICES',ways.length,'','Imported source geometry')+
        metric('WATER-BODY VERTICES',bodies.length,'','Imported source geometry')+
        metric('OSM ROAD FEATURES',roads.length,'','Tagged road-way centroids')+
        metric('OSM BRIDGE FEATURES',bridges.length,'','Bridge-tagged way centroids')+
        metric('DRAINAGE INVENTORY',data.drainageRecords||0,'','Mapped line features · hydraulic capacity/condition not supplied')+
        '</div>';
      const wayRows=ways.slice(0,15).map(point=>'<tr><td>Waterway vertex</td><td>'+escapeHTML(point.name||point.waterway_type||'Unspecified')+'</td><td>'+escapeHTML(point.latitude)+'</td><td>'+escapeHTML(point.longitude)+'</td><td>'+escapeHTML(point.source_row_number)+'</td></tr>');
      const bodyRows=bodies.slice(0,15).map(point=>'<tr><td>Water-body vertex</td><td>'+escapeHTML(point.name||point.water||point.natural||'Unspecified')+'</td><td>'+escapeHTML(point.latitude)+'</td><td>'+escapeHTML(point.longitude)+'</td><td>'+escapeHTML(point.source_row_number)+'</td></tr>');
      const osmRows=osm.slice(0,50).map(feature=>'<tr><td>'+(feature.bridge&&String(feature.bridge).toLowerCase()!=='no'?'OSM bridge-tagged feature':'OSM road feature')+'</td><td>'+escapeHTML(feature.name||feature.highway||'Unspecified')+'</td><td>'+escapeHTML(feature.latitude)+'</td><td>'+escapeHTML(feature.longitude)+'</td><td>'+escapeHTML(feature.osmId)+' · '+escapeHTML(feature.surface||'surface not tagged')+'</td></tr>');
      const table=$(tableId);
      if(table)table.innerHTML='<section class="content-card"><h3>NEARBY MAPPED FEATURE RECORDS</h3><p class="metric-foot">Layer groups can be switched independently in the map control. OSM rows are tagged feature centroids, not full road geometries or structural inspections.</p><div class="intel-table-wrap"><table class="forecast-table"><thead><tr><th>FEATURE TYPE</th><th>NAME / CLASS</th><th>LATITUDE</th><th>LONGITUDE</th><th>SOURCE / TAGS</th></tr></thead><tbody>'+wayRows.concat(bodyRows,osmRows).join('')+'</tbody></table></div></section>';
      status.textContent=(data.note||'Spatial context loaded.')+' · OSM request: '+(data.osmStatus||'not reported')+(data.osmError?' · '+data.osmError:'')+'.';
    }catch(error){
      status.innerHTML='<span class="warning-text">Spatial data unavailable: '+escapeHTML(error?.message||String(error))+'</span>';
    }
  }
  async function loadMultiHazardWorkspace(){
    const status=$('multiHazardStatus'),metrics=$('multiHazardMetrics'),evidence=$('multiHazardEvidence');
    if(!status||!metrics||!evidence)return;
    status.textContent='Reading stored environmental evidence and current global event feeds…';
    const requests=await Promise.allSettled([
      callIntelligenceHub('status'),
      state.supabase?.functions?.invoke
        ? state.supabase.functions.invoke('forecastra-multihazard',{body:{mode:'current'}})
        : Promise.reject(new Error('Supabase is not connected'))
    ]);
    const summary=requests[0].status==='fulfilled'?(requests[0].value.summary||{}):{};
    const eventResponse=requests[1].status==='fulfilled'?requests[1].value:null;
    const eventData=eventResponse?.data||null;
    const eventError=requests[1].status==='rejected'
      ?String(requests[1].reason?.message||requests[1].reason)
      :eventResponse?.error
        ?await edgeFunctionErrorMessage(eventResponse.error,'Global event request failed.')
        :eventData?.error?String(eventData.error):'';
    const events=Array.isArray(eventData?.records)?eventData.records:[];
    const eventSources=Array.isArray(eventData?.sources)?eventData.sources:[];
    const count=(value)=>Number(value||0).toLocaleString(languageLocale());
    metrics.innerHTML='<div class="metric-grid">'+
      metric('HISTORICAL WEATHER',count(summary.historicalWeatherRows),'rows','NASA POWER · Chennai reference point')+
      metric('RIVER LEVEL RECORDS',count(summary.riverLevelRows),'rows','Imported raw source reports')+
      metric('FLOOD INVENTORY',count(summary.floodInventoryRows),'rows','Historical events, not live inundation')+
      metric('DRAINAGE INVENTORY',count(summary.drainageRecords),'rows','Inventory count · capacity not checked')+
      metric('FORECAST VINTAGES',count(summary.archivedForecastRows),'rows','Stored Open-Meteo forecast snapshots')+
      metric('VERIFIED FORECAST PAIRS',count(summary.verifiedForecastPairs),'pairs','Accepted time-matched references')+
      metric('CURRENT GLOBAL EVENTS',eventError?'Not available':count(events.length),'events',eventError?'Source request failed · see details below':'GDACS / USGS current window')+
      '</div>';
    const feedRows=eventSources.length
      ?eventSources.map(source=>'<div><strong>'+escapeHTML(source.name)+'</strong><span>'+(source.ok?'Retrieved':'Unavailable')+(source.error?' · '+escapeHTML(source.error):'')+'</span></div>').join('')
      :'<div><strong>Global event feeds</strong><span>'+escapeHTML(eventError||'No source-level feed status was returned; coverage is unknown.')+'</span></div>';
    const dbError=requests[0].status==='rejected'?String(requests[0].reason?.message||requests[0].reason):'';
    const ready=[
      ['Forecast and historical weather',Number(summary.archivedForecastRows||0)>0?'Records available':'No archive rows'],
      ['Observation verification',Number(summary.verifiedForecastPairs||0)>0?'Reference pairs exist · review quality':'Not evaluated · no accepted pairs'],
      ['River and flood evidence',Number(summary.riverLevelRows||0)>0&&Number(summary.floodInventoryRows||0)>0?'Historical/raw records available':'Incomplete'],
      ['Infrastructure context',Number(summary.drainageRecords||0)>0?'Inventory available · OSM queried separately':'No drainage inventory'],
      ['Calibrated compound-hazard model','Not active']
    ];
    evidence.innerHTML='<h3>DATA READINESS BY COMPONENT</h3><div class="intel-list">'+ready.map(item=>'<div><strong>'+escapeHTML(item[0])+'</strong><span>'+escapeHTML(item[1])+'</span></div>').join('')+'</div><h3 style="margin-top:16px">GLOBAL FEED CONNECTIVITY</h3><div class="intel-list">'+feedRows+'</div>'+(dbError?'<p class="metric-foot">Database request failed: '+escapeHTML(dbError)+'</p>':'')+(eventError?'<p class="metric-foot">Event request failed: '+escapeHTML(eventError)+'</p>':'')+'<p class="metric-foot">No calibrated multi-hazard model is active. Evidence coverage is not a probability, impact score or all-clear.</p>';
    state.multiHazardEvidence={checkedAt:new Date().toISOString(),summary,events:events.length,sources:eventSources,eventError:eventError||null};
    status.textContent='Evidence assembly finished '+new Date().toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST. Source-level failures and missing verification are shown separately.';
  }

  async function loadLandslideTerrainContext(){
    const status=$('landslideTerrainStatus'),metrics=$('landslideTerrainMetrics');
    if(!status||!metrics)return;
    status.textContent='Requesting a 3 × 3 elevation sample around '+state.location.name+'…';
    try{
      const offset=0.001;
      const latitudes=[],longitudes=[];
      for(const dLat of [-offset,0,offset]){
        for(const dLon of [-offset,0,offset]){
          latitudes.push(state.location.lat+dLat);
          longitudes.push(state.location.lon+dLon);
        }
      }
      const query=new URLSearchParams({latitude:latitudes.join(','),longitude:longitudes.join(',')});
      const response=await fetch('https://api.open-meteo.com/v1/elevation?'+query.toString(),{
        cache:'no-store',
        signal:AbortSignal.timeout(12000)
      });
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.reason||payload.message||'Elevation API HTTP '+response.status);
      const values=Array.isArray(payload.elevation)?payload.elevation.map(value=>value===null?null:Number(value)):[];
      if(values.length!==9||values.some(value=>!Number.isFinite(value))){
        throw new Error('The elevation service did not return nine complete sample values.');
      }
      const dx=2*offset*111320*Math.cos(state.location.lat*Math.PI/180);
      const dy=2*offset*110574;
      const slopeEast=(values[5]-values[3])/dx;
      const slopeNorth=(values[7]-values[1])/dy;
      const slopeDegrees=Math.atan(Math.hypot(slopeEast,slopeNorth))*180/Math.PI;
      const relief=Math.max(...values)-Math.min(...values);
      state.landslideTerrain={
        location:{name:state.location.name,lat:state.location.lat,lon:state.location.lon},
        centreElevationM:values[4],
        localSlopeApproxDegrees:slopeDegrees,
        localReliefM:relief,
        gridSamples:9,
        approximateSpacingM:Math.round((dx+dy)/4),
        provider:'Open-Meteo elevation API',
        checkedAt:new Date().toISOString()
      };
      metrics.innerHTML='<div class="metric-grid">'+
        metric('CENTRE ELEVATION',num(values[4],1),'m','Open-Meteo elevation sample')+
        metric('LOCAL SLOPE APPROXIMATION',num(slopeDegrees,2),'°','3 × 3 central-gradient estimate')+
        metric('LOCAL GRID RELIEF',num(relief,1),'m','Maximum minus minimum sample')+
        metric('GRID SPACING',Math.round((dx+dy)/4),'m','Mean adjacent 3 × 3 sample spacing')+
        '</div>';
      status.textContent='Elevation sample received '+new Date(state.landslideTerrain.checkedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST. This is terrain context, not a susceptibility classification.';
    }catch(error){
      state.landslideTerrain={error:error?.message||String(error),checkedAt:new Date().toISOString()};
      status.innerHTML='<span class="warning-text">Local terrain sample unavailable: '+escapeHTML(error?.message||String(error))+'</span>';
      metrics.innerHTML='';
    }
  }

  async function loadScientificReportEvidence(){
    const status=$('scientificReportStatus'),metrics=$('scientificReportMetrics');
    if(!status||!metrics)return;
    status.textContent='Reading current dataset and validation counts…';
    try{
      const payload=await callIntelligenceHub('status',{feature:'scientific_reports'});
      const summary=payload.summary||{};
      state.intelHubData=payload;
      state.intelHubFetchedAt=payload.checkedAt;
      const quality=payload.dataQuality||{};
      state.reportEvidence={
        checkedAt:payload.checkedAt,
        summary,
        dataQuality:quality,
        datasets:(payload.datasets||[]).map(item=>({
          dataset_key:item.dataset_key,
          provider:item.provider,
          title:item.title,
          status:item.status,
          last_verified_at:item.last_verified_at,
          last_ingested_at:item.last_ingested_at
        }))
      };
      metrics.innerHTML='<div class="metric-grid">'+
        metric('FORECAST VINTAGES',Number(summary.archivedForecastRows||0).toLocaleString(languageLocale()),'rows','Stored model forecast snapshots')+
        metric('VERIFIED PAIRS',Number(summary.verifiedForecastPairs||0).toLocaleString(languageLocale()),'pairs','Time-matched independent references')+
        metric('RIVER RECORDS',Number(summary.riverLevelRows||0).toLocaleString(languageLocale()),'rows','Imported raw station records')+
        metric('FLOOD INVENTORY',Number(summary.floodInventoryRows||0).toLocaleString(languageLocale()),'rows','Historical event inventory')+
        metric('DRAINAGE INVENTORY',Number(summary.drainageRecords||0).toLocaleString(languageLocale()),'rows','Not a capacity or condition score')+
        metric('CYCLONE TRACK POINTS',Number(summary.cycloneTrackPoints||0).toLocaleString(languageLocale()),'points','IBTrACS archive rows')+
        '</div>';
      const flood=quality.floodInventory||{},weather=quality.weatherObservations||{},river=quality.riverObservations||{},
        satellite=quality.satelliteObservations||{},ops=quality.sourceOperations||{};
      const qualityRows=[
        ['Flood event coordinates',Number(flood.eventsWithSourceCoordinates||0).toLocaleString(languageLocale())+' / '+Number(flood.totalEvents||0).toLocaleString(languageLocale()),Number(flood.eventsWithoutSourceCoordinates||0).toLocaleString(languageLocale())+' still lack source coordinates'],
        ['Latest GHCN-Daily date',weather.ghcndLatestDate||'Not available','One fixed station archive; not a live station feed'],
        ['Latest METAR observation',weather.latestMetarObservationAt?new Date(weather.latestMetarObservationAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Not available',weather.latestMetarStation||'Airport station not supplied'],
        ['Latest river record',river.latestStoredObservationAt||'Not available',Number(river.rowsWithQualityReviewFlags||0).toLocaleString(languageLocale())+' records carry review flags'],
        ['Latest MODIS thermal scene',satellite.latestThermalObservationDate||'Not available','QC metadata must be present before current-condition interpretation'],
        ['Latest NDVI pixel date',satellite.latestNdviPixelDate||'Not available','Pixel coverage and product version remain spatial constraints'],
        ['Official CAP alerts',Number(ops.verifiedActiveOfficialAlertRows||0).toLocaleString(languageLocale())+' verified active','Only Actual records with a future expiry are counted'],
        ['Latest radar frame fetch',ops.latestRadarFrameFetchedAt?new Date(ops.latestRadarFrameFetchedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'}):'Not available',ops.latestRadarFrameTime||'Frame valid time not supplied'],
        ['DFSI / SoilGrids',Number(ops.dfsiRows||0)+' / '+Number(ops.soilGridsReferenceRows||0),'No source rows are currently stored']
      ];
      metrics.insertAdjacentHTML('beforeend','<section class="content-card" style="margin-top:14px"><h3>LIVE DATA QUALITY &amp; FRESHNESS</h3><p class="metric-foot">These are database coverage checks, not accuracy scores. A stored record can still be stale, flagged or unsuitable for a given analysis.</p><div class="intel-list">'+qualityRows.map(row=>'<div><strong>'+escapeHTML(row[0])+' · '+escapeHTML(row[1])+'</strong><span>'+escapeHTML(row[2])+'</span></div>').join('')+'</div></section>');
      status.textContent='Report evidence counts and data quality checked '+new Date(payload.checkedAt).toLocaleString(languageLocale(),{timeZone:'Asia/Kolkata'})+' IST. Use Export JSON for the structured snapshot or Print / Save as PDF for the current report page.';
    }catch(error){
      status.innerHTML='<span class="warning-text">Report evidence could not be loaded: '+escapeHTML(error?.message||String(error))+'</span>';
      metrics.innerHTML='';
    }
  }

  async function loadSoilWetnessContext(statusId, chartId) {
    const status=$(statusId);
    if(!status)return;
    if(!state.supabase){
      status.textContent='Supabase is not connected; ERA5-Land soil-moisture context is unavailable.';
      return;
    }
    status.textContent='Loading recent ERA5-Land daily soil-moisture estimates…';
    try{
      const variables=[
        'soil_moisture_0_to_7cm_mean',
        'soil_moisture_7_to_28cm_mean',
        'soil_moisture_28_to_100cm_mean',
        'soil_moisture_0_to_100cm_mean'
      ];
      const since=new Date(Date.now()-180*24*60*60*1000).toISOString().slice(0,10)+'T00:00:00.000Z';
      const {data,error}=await state.supabase.from('historical_climate_observations')
        .select('observed_at,value,variable')
        .eq('dataset_key','open-meteo-era5-land-chennai-daily')
        .eq('region_key','chennai_reference_13.082_80.271')
        .in('variable',variables)
        .gte('observed_at',since)
        .order('observed_at',{ascending:true})
        .order('variable',{ascending:true})
        .limit(1000);
      if(error)throw error;
      const rows=Array.isArray(data)?data:[];
      if(!rows.length){
        status.textContent='No ERA5-Land soil-moisture rows were returned for the recent 180-day window.';
        return;
      }
      const labels=[...new Set(rows.map(row=>String(row.observed_at).slice(0,10)))].sort();
      const valuesByVariable=new Map(variables.map(variable=>[variable,new Map()]));
      rows.forEach(row=>{
        const value=row.value===null||row.value===undefined?NaN:Number(row.value);
        if(Number.isFinite(value)&&valuesByVariable.has(row.variable)){
          valuesByVariable.get(row.variable).set(String(row.observed_at).slice(0,10),value);
        }
      });
      const labelsText={
        soil_moisture_0_to_7cm_mean:'0–7 cm surface',
        soil_moisture_7_to_28cm_mean:'7–28 cm shallow',
        soil_moisture_28_to_100cm_mean:'28–100 cm deeper',
        soil_moisture_0_to_100cm_mean:'0–100 cm bulk layer'
      };
      const palette=['#3cb5d2','#5fc79c','#e5a13b','#a88ce0'];
      const datasets=variables.map((variable,index)=>({
        label:labelsText[variable],
        data:labels.map(day=>valuesByVariable.get(variable).has(day)?valuesByVariable.get(variable).get(day):null),
        borderColor:palette[index],pointRadius:0,tension:.12,spanGaps:false
      })).filter(dataset=>dataset.data.some(value=>value!==null));
      if(datasets.length){
        chart(chartId,'line',labels,datasets,{
          scales:{y:{beginAtZero:true,title:{display:true,text:'Volumetric soil water content (m³/m³)'}},x:{ticks:{maxTicksLimit:8}}}
        });
      }
      status.textContent=rows.length.toLocaleString(languageLocale())+' stored daily variable rows · '+labels.length+' distinct dates · latest '+labels[labels.length-1]+'. ERA5-Land ~0.1° gridded reanalysis; not a ground soil probe.';
    }catch(error){
      status.innerHTML='<span class="warning-text">Soil-moisture context unavailable: '+escapeHTML(error?.message||String(error))+'</span>';
    }
  }

  async function loadClimateArchiveEvidence(){
    const status=$('climateArchiveStatus');
    if(!status)return;
    if(!state.supabase){status.textContent='Supabase is not configured; historical archive charts could not be loaded.';return;}
    status.textContent='Reading each NASA, ECMWF and NOAA archive independently…';

    const failures=[];
    const markFailure=(name,error)=>{
      const message=error?.message||String(error);
      failures.push(name+': '+message);
      console.warn('Climate archive source unavailable ('+name+'):',error);
    };
    const emptyChart=(id,type='line')=>chart(id,type,[],[]);
    const fetchEra5Variable=async variable=>{
      const rows=[],pageSize=1000;
      for(let offset=0;offset<5000;offset+=pageSize){
        const {data,error}=await state.supabase.from('historical_climate_observations')
          .select('observed_at,value')
          .eq('dataset_key','open-meteo-era5-chennai-daily')
          .eq('region_key','chennai_reference_13.082_80.271')
          .eq('variable',variable)
          .order('observed_at',{ascending:true})
          .range(offset,offset+pageSize-1);
        if(error)throw error;
        if(!Array.isArray(data)||!data.length)break;
        rows.push(...data);
        if(data.length<pageSize)break;
      }
      return rows;
    };
    const monthlyFromRows=(rows,mode)=>{
      const groups=new Map();
      (Array.isArray(rows)?rows:[]).forEach(row=>{
        const raw=row.value,value=raw===null||raw===undefined||raw===''?NaN:Number(raw);
        if(!row.observed_at||!Number.isFinite(value))return;
        const month=String(row.observed_at).slice(0,7);
        if(!groups.has(month))groups.set(month,{sum:0,count:0});
        const group=groups.get(month);group.sum+=value;group.count++;
      });
      const labels=[...groups.keys()].sort();
      return {labels,values:labels.map(label=>mode==='sum'?groups.get(label).sum:groups.get(label).sum/groups.get(label).count)};
    };
    const align=(labels,series)=>{
      const values=new Map((series?.labels||[]).map((label,index)=>[label,series.values[index]]));
      return labels.map(label=>values.has(label)?values.get(label):null);
    };

    // NASA POWER daily point values. Temperature is averaged by month;
    // daily precipitation is summed to monthly total. Both remain NASA grid data.
    let powerRows=[],powerTemperature={labels:[],values:[]},powerRainfall={labels:[],values:[]};
    try{
      powerRows=await loadMonthlyWeatherRows();
      powerTemperature=monthlyAggregate(powerRows,'temperature_mean_c','mean');
      powerRainfall=monthlyAggregate(powerRows,'precipitation_mm_day','sum');
    }catch(error){markFailure('NASA POWER',error);}

    // ERA5 temperature and precipitation are read independently. One unavailable
    // variable must not suppress the other variable or the ERA5-Land graphs.
    let era5TemperatureRows=[],era5RainRows=[];
    const [era5TempResult,era5RainResult]=await Promise.allSettled([
      fetchEra5Variable('temperature_2m_mean'),
      fetchEra5Variable('precipitation_sum')
    ]);
    if(era5TempResult.status==='fulfilled')era5TemperatureRows=era5TempResult.value;
    else markFailure('ERA5 temperature',era5TempResult.reason);
    if(era5RainResult.status==='fulfilled')era5RainRows=era5RainResult.value;
    else markFailure('ERA5 precipitation',era5RainResult.reason);
    const era5Temperature=monthlyFromRows(era5TemperatureRows,'mean');
    const era5Rainfall=monthlyFromRows(era5RainRows,'sum');

    // ERA5-Land: keep the temperature and soil variables separate from ERA5.
    const landVariables=[
      'temperature_2m_mean',
      'soil_moisture_0_to_7cm_mean',
      'soil_moisture_7_to_28cm_mean',
      'soil_moisture_28_to_100cm_mean',
      'soil_moisture_0_to_100cm_mean',
      'soil_temperature_0_to_7cm_mean'
    ];
    let landRows=[];
    try{
      const pageSize=1000;
      for(let offset=0;offset<40000;offset+=pageSize){
        const {data,error}=await state.supabase.from('historical_climate_observations')
          .select('observed_at,value,variable')
          .eq('dataset_key','open-meteo-era5-land-chennai-daily')
          .eq('region_key','chennai_reference_13.082_80.271')
          .in('variable',landVariables)
          .gte('observed_at','2017-01-01T00:00:00.000Z')
          .order('observed_at',{ascending:true})
          .order('variable',{ascending:true})
          .range(offset,offset+pageSize-1);
        if(error)throw error;
        if(!Array.isArray(data)||!data.length)break;
        landRows.push(...data);
        if(data.length<pageSize)break;
      }
    }catch(error){markFailure('ERA5-Land',error);}

    const landByVariable=new Map(landVariables.map(variable=>[variable,[]]));
    landRows.forEach(row=>{if(landByVariable.has(row.variable))landByVariable.get(row.variable).push(row);});
    const landTemperature=monthlyFromRows(landByVariable.get('temperature_2m_mean')||[],'mean');
    const soilMonthlyVariables=[
      'soil_moisture_0_to_7cm_mean',
      'soil_moisture_7_to_28cm_mean',
      'soil_moisture_28_to_100cm_mean',
      'soil_moisture_0_to_100cm_mean'
    ];
    const soilMonthly=soilMonthlyVariables.map(variable=>({
      variable,series:monthlyFromRows(landByVariable.get(variable)||[],'mean')
    }));
    const soilTempMonthly=monthlyFromRows(landByVariable.get('soil_temperature_0_to_7cm_mean')||[],'mean');

    // NASA GISTEMP is a global land-ocean anomaly series, not a Chennai series.
    let globalRows=[];
    try{
      const {data,error}=await state.supabase.from('historical_climate_observations')
        .select('observed_at,value')
        .eq('dataset_key','nasa-gistemp-v4')
        .eq('region_key','global')
        .eq('variable','global_mean_surface_temperature_anomaly')
        .order('observed_at',{ascending:true}).limit(2500);
      if(error)throw error;
      globalRows=(Array.isArray(data)?data:[]).filter(row=>row.observed_at&&row.value!==null&&Number.isFinite(Number(row.value)));
    }catch(error){markFailure('NASA GISTEMP',error);}

    // NOAA monthly view is a separate station-observation graph. It may time out
    // independently; never let it block the NASA or ERA5-Land charts.
    let stationRows=[],stationError=null;
    try{
      const {data,error}=await state.supabase.from('ghcnd_chennai_monthly_summary')
        .select('observation_month,daily_records,mean_daily_average_temperature_c,mean_daily_maximum_temperature_c,mean_daily_minimum_temperature_c,monthly_precipitation_mm')
        .eq('station_id','IN020040900')
        .order('observation_month',{ascending:true}).limit(1600);
      if(error)throw error;
      stationRows=Array.isArray(data)?data:[];
    }catch(error){
      stationError=error?.message||String(error);
      markFailure('NOAA GHCN-Daily monthly summary',error);
    }

    // Render each graph even when its companion archive is unavailable.
    const tempLabels=[...new Set([...powerTemperature.labels,...era5Temperature.labels,...landTemperature.labels])].sort();
    if(tempLabels.length){
      chart('climateHistoricalTempChart','line',tempLabels,[
        {label:'NASA POWER · monthly mean (°C)',data:align(tempLabels,powerTemperature),borderColor:'#45b9d6',pointRadius:0,tension:.15},
        {label:'ECMWF ERA5 · monthly mean (°C)',data:align(tempLabels,era5Temperature),borderColor:'#f0a35c',pointRadius:0,tension:.15},
        {label:'ECMWF ERA5-Land · monthly mean (°C)',data:align(tempLabels,landTemperature),borderColor:'#65c98f',pointRadius:0,tension:.15}
      ],{scales:{y:{title:{display:true,text:'°C'}},x:{ticks:{maxTicksLimit:10}}}});
    }else emptyChart('climateHistoricalTempChart');

    const rainLabels=[...new Set([...powerRainfall.labels,...era5Rainfall.labels])].sort();
    if(rainLabels.length){
      chart('climateHistoricalRainChart','bar',rainLabels,[
        {label:'NASA POWER · monthly precipitation (mm)',data:align(rainLabels,powerRainfall),backgroundColor:'rgba(53,181,220,.58)',borderColor:'#35b5dc',borderWidth:1},
        {label:'ECMWF ERA5 · monthly precipitation (mm)',data:align(rainLabels,era5Rainfall),backgroundColor:'rgba(240,163,92,.58)',borderColor:'#f0a35c',borderWidth:1}
      ],{scales:{y:{beginAtZero:true,title:{display:true,text:'mm/month'}},x:{ticks:{maxTicksLimit:10}}}});
    }else emptyChart('climateHistoricalRainChart','bar');

    if(globalRows.length){
      chart('climateGlobalAnomalyChart','line',globalRows.map(row=>String(row.observed_at).slice(0,7)),[{
        label:'Global temperature anomaly (°C) · GISTEMP v4',
        data:globalRows.map(row=>Number(row.value)),borderColor:'#f0a35c',pointRadius:0,tension:.15
      }],{scales:{y:{title:{display:true,text:'°C anomaly · 1951–1980 baseline'}},x:{ticks:{maxTicksLimit:10}}}});
    }else emptyChart('climateGlobalAnomalyChart');

    const soilLabels=[...new Set(soilMonthly.flatMap(item=>item.series.labels))].sort();
    if(soilLabels.length){
      const soilNames={
        soil_moisture_0_to_7cm_mean:'0–7 cm surface',
        soil_moisture_7_to_28cm_mean:'7–28 cm shallow',
        soil_moisture_28_to_100cm_mean:'28–100 cm deeper',
        soil_moisture_0_to_100cm_mean:'0–100 cm bulk'
      };
      const soilColors=['#3cb5d2','#5fc79c','#e5a13b','#a88ce0'];
      chart('climateSoilMoistureChart','line',soilLabels,soilMonthly.map((item,index)=>({
        label:soilNames[item.variable]+' (m³/m³)',data:align(soilLabels,item.series),
        borderColor:soilColors[index],pointRadius:0,tension:.12,spanGaps:false
      })),{scales:{y:{beginAtZero:true,title:{display:true,text:'Volumetric soil water content (m³/m³)'}},x:{ticks:{maxTicksLimit:10}}}});
    }else emptyChart('climateSoilMoistureChart');

    if(soilTempMonthly.labels.length){
      chart('climateSoilTemperatureChart','line',soilTempMonthly.labels,[{
        label:'ERA5-Land mean soil temperature · 0–7 cm (°C)',
        data:soilTempMonthly.values,borderColor:'#e5a13b',pointRadius:0,tension:.12
      }],{scales:{y:{title:{display:true,text:'°C'}},x:{ticks:{maxTicksLimit:10}}}});
    }else emptyChart('climateSoilTemperatureChart');

    const stationStatus=$('ghcndStationStatus');
    if(stationError){
      emptyChart('ghcndStationTempChart');
      emptyChart('ghcndStationRainChart','bar');
      if(stationStatus)stationStatus.textContent='NOAA GHCN-Daily monthly summary is temporarily unavailable: '+stationError+'. Other NASA POWER, GISTEMP, ERA5 and ERA5-Land charts remain independently available.';
    }else if(stationRows.length){
      const stationLabels=stationRows.map(row=>String(row.observation_month).slice(0,7));
      chart('ghcndStationTempChart','line',stationLabels,[
        {label:'TAVG · monthly mean of daily averages (°C)',data:stationRows.map(row=>row.mean_daily_average_temperature_c===null?null:Number(row.mean_daily_average_temperature_c)),borderColor:'#45b9d6',pointRadius:0,tension:.12,spanGaps:false},
        {label:'TMAX · monthly mean of daily maxima (°C)',data:stationRows.map(row=>row.mean_daily_maximum_temperature_c===null?null:Number(row.mean_daily_maximum_temperature_c)),borderColor:'#e5a13b',pointRadius:0,tension:.12,spanGaps:false},
        {label:'TMIN · monthly mean of daily minima (°C)',data:stationRows.map(row=>row.mean_daily_minimum_temperature_c===null?null:Number(row.mean_daily_minimum_temperature_c)),borderColor:'#65c98f',pointRadius:0,tension:.12,spanGaps:false}
      ],{scales:{y:{title:{display:true,text:'°C'}},x:{ticks:{maxTicksLimit:10}}}});
      chart('ghcndStationRainChart','bar',stationLabels,[{
        label:'Reported daily precipitation summed within month (mm)',
        data:stationRows.map(row=>row.monthly_precipitation_mm===null?null:Number(row.monthly_precipitation_mm)),
        backgroundColor:'rgba(53,181,220,.58)',borderColor:'#35b5dc',borderWidth:1
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'mm/month'}},x:{ticks:{maxTicksLimit:10}}}});
      const stationDays=stationRows.reduce((sum,row)=>sum+Number(row.daily_records||0),0);
      if(stationStatus)stationStatus.textContent='NOAA station IN020040900 · '+stationRows.length.toLocaleString(languageLocale())+' monthly groups · '+stationDays.toLocaleString(languageLocale())+' daily station-date records · '+String(stationRows[0].observation_month)+' to '+String(stationRows[stationRows.length-1].observation_month)+' · daily series are incomplete by variable and have not been gap-filled.';
    }else{
      emptyChart('ghcndStationTempChart');
      emptyChart('ghcndStationRainChart','bar');
      if(stationStatus)stationStatus.textContent='No monthly NOAA GHCN-Daily summary rows were returned for station IN020040900.';
    }

    const powerEnd=powerRows[powerRows.length-1]?.observation_date||'not loaded';
    const era5End=era5TemperatureRows[era5TemperatureRows.length-1]?.observed_at?.slice(0,10)||'not loaded';
    const landEnd=landRows[landRows.length-1]?.observed_at?.slice(0,10)||'not loaded';
    const gistempStart=globalRows[0]?.observed_at?.slice(0,7)||'not loaded';
    const gistempEnd=globalRows[globalRows.length-1]?.observed_at?.slice(0,7)||'not loaded';
    status.textContent=
      powerRows.length.toLocaleString(languageLocale())+' NASA POWER daily rows · latest '+powerEnd+
      ' · '+era5TemperatureRows.length.toLocaleString(languageLocale())+' ERA5 temperature days / '+
      era5RainRows.length.toLocaleString(languageLocale())+' rainfall days · latest '+era5End+
      ' · '+landRows.length.toLocaleString(languageLocale())+' ERA5-Land daily variable rows since 2017 · latest '+landEnd+
      ' · '+globalRows.length.toLocaleString(languageLocale())+' global GISTEMP months ('+gistempStart+' to '+gistempEnd+')'+
      ' · '+stationRows.length.toLocaleString(languageLocale())+' NOAA monthly station groups'+
      (failures.length?' · '+failures.length+' source(s) need attention; unaffected graphs were still rendered.':' · all archive source queries completed.');
    if(failures.length)status.classList.add('warning-strip');else status.classList.remove('warning-strip');
  }

  async function loadTimelineData(){
    const status=$('intelTimelineStatus');if(!status)return;status.textContent='Verifying Student Plus access…';
    try{const {data:allowed,error:accessError}=await state.supabase.rpc('has_forecastra_student_plus_access');if(accessError||allowed!==true)throw new Error('Student Plus access is required for the Interactive Timeline.');status.textContent='Loading stored NASA POWER daily rows…';const rows=await loadMonthlyWeatherRows(),temp=monthlyAggregate(rows,'temperature_mean_c','mean'),rain=monthlyAggregate(rows,'precipitation_mm_day','sum');
      if(temp.labels.length)chart('timelineTempChart','line',temp.labels,[{label:'Monthly mean temperature (°C)',data:temp.values,borderWidth:2,pointRadius:0,tension:.15}],{scales:{y:{title:{display:true,text:'°C'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8}}}});
      if(rain.labels.length)chart('timelineRainChart','bar',rain.labels,[{label:'Monthly precipitation total (mm)',data:rain.values,borderWidth:1}],{scales:{y:{beginAtZero:true,title:{display:true,text:'mm/month'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8}}}});
      status.textContent=rows.length+' stored daily records grouped into '+temp.labels.length+' monthly temperature means and '+rain.labels.length+' precipitation totals · '+(rows[0]?.observation_date||'')+' to '+(rows[rows.length-1]?.observation_date||'')+'.';
    }catch(error){status.innerHTML='<span class="warning-text">Timeline unavailable: '+escapeHTML(error?.message||String(error))+'</span>';}
  }
  function calculateRainScenario(){
    const base=Number($('scenarioRainBase')?.value);
    const change=Number($('scenarioRainChange')?.value);
    const duration=Number($('scenarioDurationHours')?.value);
    const area=Number($('scenarioAreaHa')?.value);
    const coefficient=Number($('scenarioRunoffC')?.value);
    const result=$('scenarioResult');
    if(!result)return;
    if(!Number.isFinite(base)||base<0||base>1000||
       !Number.isFinite(change)||change< -100||change>500||
       !Number.isFinite(duration)||duration<=0||duration>168||
       !Number.isFinite(area)||area<=0||area>100000||
       !Number.isFinite(coefficient)||coefficient<0.05||coefficient>1){
      result.innerHTML='<span>INPUT CHECK</span><strong>Invalid values</strong><p>Check event rainfall, change, duration, catchment area and runoff coefficient bounds.</p>';
      return;
    }
    const adjustedRain=base*(1+change/100);
    const intensity=adjustedRain/duration;
    const runoff=0.00278*coefficient*intensity*area;
    const label=String($('scenarioLabel')?.value||'Illustrative scenario').slice(0,80);
    result.innerHTML='<span>'+escapeHTML(label.toUpperCase())+'</span><strong>'+adjustedRain.toFixed(1)+' mm</strong>'+
      '<p>Adjusted rainfall depth: '+adjustedRain.toFixed(1)+' mm · average intensity: '+intensity.toFixed(2)+' mm/hour · illustrative peak runoff estimate: '+runoff.toFixed(3)+' m³/s.</p>'+
      '<p class="metric-foot">Q = 0.00278 × '+coefficient.toFixed(2)+' × '+intensity.toFixed(2)+' × '+area.toFixed(1)+' ha. Runoff coefficient and catchment area are user-supplied assumptions.</p>';
    state.whatIfScenario={
      label,
      baselineRainfallMm:base,
      rainfallChangePercent:change,
      adjustedRainfallMm:adjustedRain,
      durationHours:duration,
      averageIntensityMmPerHour:intensity,
      catchmentAreaHectares:area,
      runoffCoefficient:coefficient,
      rationalMethodPeakRunoffM3s:runoff,
      method:'Rational Method screening calculation; not a calibrated catchment model',
      calculatedAt:new Date().toISOString()
    };
  }
  function bindIntelligencePageEvents(){
    $('refreshEventIntelligence')?.addEventListener('click',loadEventIntelligence);
    $('refreshWeatherRadar')?.addEventListener('click',()=>renderPage());
    $('refreshEnsemble')?.addEventListener('click',loadEnsembleModels);
    $('refreshStationNetwork')?.addEventListener('click',loadScienceReadiness);
    $('refreshLiveMetar')?.addEventListener('click',loadLiveMetar);
    $('refreshFloodMap')?.addEventListener('click',()=>renderPage());
    $('refreshMultiHazard')?.addEventListener('click',loadMultiHazardWorkspace);
    $('refreshRiverIntel')?.addEventListener('click',loadRiverIntelligence);
    $('refreshInfrastructure')?.addEventListener('click',()=>renderPage());
    $('refreshDigitalTwin')?.addEventListener('click',()=>renderPage());
    $('refreshIntelTimeline')?.addEventListener('click',loadTimelineData);
    $('runRainScenario')?.addEventListener('click',calculateRainScenario);
    ['scenarioRainBase','scenarioRainChange','scenarioDurationHours','scenarioAreaHa','scenarioRunoffC'].forEach(id=>$(id)?.addEventListener('input',calculateRainScenario));
    document.querySelectorAll('[data-open-intel]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.openIntel)));
    if(state.page==='Event Intelligence')loadEventIntelligence();
    if(state.page==='Weather Radar')loadWeatherRadar();
    if(state.page==='Ensemble Forecasting')loadEnsembleModels();
    if(state.page==='Weather Station Network'){loadScienceReadiness();loadLiveMetar();}
    if(state.page==='Flood Inundation Mapping')loadFloodMapping();
    if(state.page==='Multi-Hazard Interaction')loadMultiHazardWorkspace();
    if(state.page==='River Intelligence')loadRiverIntelligence();
    if(state.page==='Infrastructure Intelligence')loadInfrastructureIntel();
    if(state.page==='Environmental Digital Twin')loadInfrastructureIntel('digitalTwinMap','digitalTwinStatus','digitalTwinMetrics','digitalTwinFeatureTable');
    if(state.page==='Interactive Timeline')loadTimelineData();
    if(state.page==='Climate Analytics')loadClimateArchiveEvidence();
    if(state.page==='Scientific Reports')loadScientificReportEvidence();
    if(state.page==='Landslide Susceptibility Screening'){
      const daily=state.weather?.daily||{},idx=dailyForecastIndices(daily,7);
      if(idx.length)chart('landslideRainChart','bar',idx.map(i=>daily.time[i]),[{label:'Forecast precipitation (mm/day)',data:idx.map(i=>daily.precipitation_sum?.[i]??null)}],{scales:{y:{beginAtZero:true,title:{display:true,text:'mm/day'},ticks:{color:'#90a4b8'}},x:{ticks:{color:'#90a4b8',maxTicksLimit:7}}}});
      loadLandslideTerrainContext();
    }
    if(state.page==='Waterlogging & Stagnant Water'){
      bindWaterloggingStreetLensEvents();
      loadWaterloggingStreetLens();
    }
    calculateRainScenario();
  }
  function renderPage() {
    const restrictedStudentFeature=!state.studentPlusAccess&&STUDENT_PLAN_FEATURE_PAGES.has(state.page);
    if (state.thermalMap) { state.thermalMap.remove(); state.thermalMap = null; state.thermalOverlay = null; state.thermalBaseLayer = null; state.thermalStreetLayer = null; state.thermalLocationMarker = null; state.thermalLayerControl = null; state.thermalAuxiliaryLayers = {}; state.vegetationOverlay = null; state.thermalRequestToken = (state.thermalRequestToken || 0) + 1; }
    if(state.trafficIndiaMap){try{state.trafficIndiaMap.remove();}catch(_){}state.trafficIndiaMap=null;state.trafficIndiaLayers=null;}
    destroyWaterloggingNative360();
    state.waterloggingStreetDataRequestToken=(state.waterloggingStreetDataRequestToken||0)+1;
    (state.intelMaps || []).forEach(map => { try { map.remove(); } catch (_) {} }); state.intelMaps=[]; state.waterloggingStreetMap=null;state.waterloggingStreetLayer=null;state.waterloggingSatelliteLayer=null;state.waterloggingRoadLayer=null;state.waterloggingBuildingLayer=null;state.waterloggingStreetMarker=null;state.waterloggingStreetData=null;state.waterloggingStreetDataLocationKey=null;state.waterlogging3DEntities=[];state.disasterMap=null;state.disasterMarkerLayer=null;state.disasterVisibleRecords=[];state.radarOverlay=null;
    destroyCharts(); destroyGlobe();
    const view = $('pageView');
    const templates = {
      'Global Intelligence': globalIntelligencePage,
      'Event Intelligence': eventIntelligencePage,
      'Weather Radar': weatherRadarPage,
      'Ensemble Forecasting': ensembleForecastPage,
      'Weather Station Network': weatherStationNetworkPage,
      'Flood Inundation Mapping': floodMappingPage,
      'Landslide Susceptibility Screening': landslideScreeningPage,
      'River Intelligence': riverIntelligencePage,
      'Multi-Hazard Interaction': multiHazardResearchPage,
      'Forecast Validation Centre': forecastValidationPage,
      'Infrastructure Intelligence': infrastructureIntelPage,
      'Environmental Digital Twin': digitalTwinPage,
      'What-If Scenario Lab': whatIfScenarioPage,
      'Interactive Timeline': interactiveTimelinePage,
      'Scientific Reports': scientificReportsPage,
      'Overview': overviewPage,
      '3D Earth': globePage,
      'Waterlogging & Stagnant Water': waterloggingPage,
      'Traffic Impact': trafficImpactPage,
      'Weather': weatherPage,
      'Rainfall': rainfallPage,
      'Flood Intelligence': floodPage,
      'Cyclone Tracking': cyclonePage,
      'Ocean & Tsunami': oceanIntelligencePage,
      'Thermal Satellite': thermalSatellitePage,
      'Climate Analytics': climatePage,
      'Disaster Monitoring': disasterPage,
      'Historical Explorer': historicalPage,
      'Research AI': chatMarkup,
      'Research Projects': researchProjectsPage,
      'College Workspace': collegeWorkspacePage,
      'Data Laboratory': dataLabPage,
      'Reports': reportsPage,
      'Plans & Access': plansPage,
      'Notification': notificationsPage,
      'API Management': apiManagementPage,
      'Settings': settingsPage
    };
    view.innerHTML = restrictedStudentFeature ? studentPlanFeatureGatePage(state.page) : (templates[state.page] || globalIntelligencePage)();
    if(!restrictedStudentFeature&&state.page==='Research AI') {
      updateAIUsagePanel();
      refreshDailyUsage();
    }
    if(!restrictedStudentFeature&&state.page==='Data Laboratory'&&state.dataset)renderDatasetOutput();
    if(!restrictedStudentFeature&&state.page==='Ocean & Tsunami'){
      loadPsmSlChennai();
      loadMarineModelEvidence();
    }
    if(!restrictedStudentFeature&&state.page==='Landslide Susceptibility Screening')loadSoilWetnessContext('landslideSoilStatus','landslideSoilMoistureChart');
    
    const qualityMarkup=restrictedStudentFeature?'':pageQualityNoticeMarkup();
    if(qualityMarkup){
      const primaryHeading=view.querySelector('.page-heading, .overview-heading, .api-page-heading');
      if(primaryHeading)primaryHeading.insertAdjacentHTML('afterend',qualityMarkup);
      else view.insertAdjacentHTML('afterbegin',qualityMarkup);
    }
    document.body.classList.toggle('research-ai-active',state.page==='Research AI');
    $('topTitle').textContent = state.page;
    $('topKicker').textContent = ({'Global Intelligence':'WORLDWIDE SITUATIONAL PICTURE','Weather Radar':'RADAR OBSERVATION','Ensemble Forecasting':'MULTI-MODEL FORECAST COMPARISON','Weather Station Network':'OBSERVATION ARCHIVE AND QC','Flood Inundation Mapping':'HISTORICAL EVENT MAPPING','River Intelligence':'HYDROLOGICAL OBSERVATION RECORDS','Forecast Validation Centre':'INDEPENDENT MODEL VERIFICATION','Environmental Digital Twin':'GEOSPATIAL CONTEXT PREVIEW','3D Earth':'GLOBAL OBSERVATION','Thermal Satellite':'SATELLITE IMAGERY WORKSPACE','Research AI':'ENVIRONMENTAL RESEARCH ASSISTANT','Data Laboratory':'DATA ANALYSIS WORKSPACE','API Management':'CONNECTED SERVICES','Settings':'WORKSPACE CONFIGURATION'}[state.page] || 'ENVIRONMENTAL INTELLIGENCE WORKSPACE');
    document.querySelectorAll('.nav-item').forEach(button => {
      button.classList.toggle('active', button.dataset.page === state.page);
      const isStudentPlus=STUDENT_PLAN_FEATURE_PAGES.has(button.dataset.page)||button.dataset.planTier==='student-plus';
      let planTag=button.querySelector('.nav-plan-tag');
      if(isStudentPlus&&!planTag){planTag=document.createElement('span');planTag.className='nav-plan-tag';planTag.textContent='PLUS';planTag.style.cssText='margin-left:auto;padding:2px 5px;border:1px solid var(--line);border-radius:5px;font-size:8px;line-height:1.2;color:var(--muted);letter-spacing:.04em';button.appendChild(planTag);}
      else if(!isStudentPlus&&planTag)planTag.remove();
    });
    bindPageEvents();
    if(!restrictedStudentFeature){
      bindIntelligencePageEvents();
      if(state.page==='Traffic Impact')bindTrafficPageEvents();
      if(state.page==='Traffic Impact')loadTrafficContext(false);
      if (state.page === 'Ocean & Tsunami' && !state.ocean && !state.oceanError) loadOceanData();
      if (state.page === 'Global Intelligence') { createGlobe('globalGlobe'); loadGlobalIntelligenceFeeds(); }
      if (state.page === '3D Earth' || state.page === 'Cyclone Tracking') { createGlobe(state.page==='3D Earth'?'earthGlobe':'cycloneGlobe', true); }
      if(state.page==='3D Earth')loadSelectedLocationImpact();
      renderChartsForPage();
    }
    applyInterfaceLanguage();
    if (!restrictedStudentFeature && state.page === 'Research AI') {
      renderChatHistory();
      checkAIConnection();
      loadSupabaseResearchHistory();
    }
  }
  function renderChartSvgFallback(canvas,type,labels,datasets){
    const container=canvas?.parentElement;
    if(!container)return;
    container.querySelectorAll('.chart-empty-state,.chart-svg-fallback').forEach(node=>node.remove());
    if(state.charts[canvas.id]){try{state.charts[canvas.id].destroy();}catch(_){}delete state.charts[canvas.id];}
    const safeLabels=Array.isArray(labels)?labels.map(value=>String(value??'')):[];
    const safeSets=(Array.isArray(datasets)?datasets:[]).map(set=>({
      label:String(set.label||'Series'),
      color:/^(#[0-9a-f]{3,8}|rgba?\([0-9.,% ]+\))$/i.test(String(set.borderColor||set.backgroundColor||''))?String(set.borderColor||set.backgroundColor):'#45b9d6',
      values:(Array.isArray(set.data)?set.data:[]).map(value=>value===null||value===undefined||value===''?null:Number(value))
    }));
    const all=safeSets.flatMap(set=>set.values).filter(Number.isFinite);
    if(!safeLabels.length||!all.length){
      canvas.hidden=true;
      const empty=document.createElement('div');empty.className='chart-empty-state';empty.textContent='No valid source values are available. Missing data is not zero.';container.append(empty);return;
    }
    const W=760,H=270,L=62,R=18,T=16,B=48,PW=W-L-R,PH=H-T-B;
    let min=Math.min(...all),max=Math.max(...all);if(min===max){min-=1;max+=1;}const pad=(max-min)*.08;min-=pad;max+=pad;
    const x=i=>L+(safeLabels.length<2?PW/2:(i/(safeLabels.length-1))*PW);
    const y=v=>T+((max-v)/(max-min))*PH;
    const esc=value=>escapeHTML(String(value));
    let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Data chart fallback" preserveAspectRatio="none">';
    for(let tick=0;tick<=4;tick++){const v=max-(max-min)*tick/4,yy=y(v);svg+='<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" class="svg-chart-grid"/><text x="'+(L-9)+'" y="'+(yy+4)+'" text-anchor="end" class="svg-chart-axis">'+esc(v.toFixed(1))+'</text>';}
    const tickCount=Math.min(6,safeLabels.length);
    for(let i=0;i<tickCount;i++){const index=tickCount===1?0:Math.round(i*(safeLabels.length-1)/(tickCount-1));svg+='<text x="'+x(index)+'" y="'+(H-22)+'" text-anchor="middle" class="svg-chart-axis">'+esc(safeLabels[index].slice(0,16))+'</text>';}
    safeSets.forEach((set,si)=>{
      if(type==='bar'&&safeSets.length===1){
        const barW=Math.max(2,Math.min(24,PW/safeLabels.length*.62));
        set.values.forEach((value,i)=>{if(!Number.isFinite(value))return;const yy=y(value),zero=y(Math.max(min,Math.min(max,0)));svg+='<rect x="'+(x(i)-barW/2)+'" y="'+Math.min(yy,zero)+'" width="'+barW+'" height="'+Math.max(1,Math.abs(zero-yy))+'" fill="'+set.color+'" opacity=".78"><title>'+esc(safeLabels[i])+': '+esc(value)+'</title></rect>';});
      }else{
        let segment=[];
        const flush=()=>{
          if(segment.length>1)svg+='<polyline points="'+segment.join(' ')+'" fill="none" stroke="'+set.color+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
          else if(segment.length===1){const [cx,cy]=segment[0].split(',');svg+='<circle cx="'+cx+'" cy="'+cy+'" r="3.2" fill="'+set.color+'"/>';}
          segment=[];
        };
        set.values.forEach((value,i)=>{if(!Number.isFinite(value)){flush();return;}segment.push(x(i)+','+y(value));});flush();
      }
    });
    const legendY=H-4;let legendX=L;
    safeSets.forEach(set=>{svg+='<line x1="'+legendX+'" y1="'+legendY+'" x2="'+(legendX+17)+'" y2="'+legendY+'" stroke="'+set.color+'" stroke-width="3"/><text x="'+(legendX+22)+'" y="'+(legendY+4)+'" class="svg-chart-legend">'+esc(set.label.slice(0,34))+'</text>';legendX+=Math.min(230,Math.max(100,set.label.length*5.2+35));});
    svg+='</svg>';
    const wrapper=document.createElement('div');wrapper.className='chart-svg-fallback';wrapper.setAttribute('role','img');wrapper.setAttribute('aria-label','Chart.js unavailable; showing a basic chart from the same stored values');wrapper.innerHTML=svg;
    canvas.hidden=true;
    canvas.setAttribute('aria-hidden','true');
    canvas.style.setProperty('display','none','important');
    container.append(wrapper);
  }

  const GRAPH_TERMS = {
    ta: {
      'line chart':'கோட்டு விளக்கப்படம்','bar chart':'பட்டை விளக்கப்படம்','graph explanation':'விளக்கப்பட விளக்கம்',
      'precipitation probability':'மழைப்பொழிவு நிகழ்தகவு','relative humidity':'சார்பு ஈரப்பதம்','wind speed':'காற்றின் வேகம்',
      'water level':'நீர்மட்டம்','sea surface':'கடல் மேற்பரப்பு','land surface':'நில மேற்பரப்பு','temperature anomaly':'வெப்பநிலை விலகல்',
      'maximum temperature':'அதிகபட்ச வெப்பநிலை','minimum temperature':'குறைந்தபட்ச வெப்பநிலை','daily precipitation':'தினசரி மழைப்பொழிவு',
      'hourly precipitation':'மணிநேர மழைப்பொழிவு','daily rainfall':'தினசரி மழைப்பொழிவு','cloud cover':'மேக மூட்டம்',
      'forecast':'முன்னறிவிப்பு','historical':'வரலாற்று','hourly':'மணிநேர','daily':'தினசரி','weekly':'வாராந்திர','monthly':'மாதாந்திர',
      'yearly':'ஆண்டு','annual':'ஆண்டு','rainfall':'மழைப்பொழிவு','precipitation':'மழைப்பொழிவு','rain':'மழை','probability':'நிகழ்தகவு',
      'temperature':'வெப்பநிலை','temp':'வெப்பநிலை','maximum':'அதிகபட்ச','minimum':'குறைந்தபட்ச','max':'அதிகபட்ச','min':'குறைந்தபட்ச',
      'average':'சராசரி','mean':'சராசரி','median':'நடுப்பெறுமானம்','wind':'காற்று','humidity':'ஈரப்பதம்','cloud':'மேகம்',
      'pressure':'அழுத்தம்','surface':'மேற்பரப்பு','land':'நில','river':'நதி','observed':'பதிவுசெய்யப்பட்ட','observation':'கண்காணிப்பு',
      'observations':'கண்காணிப்புகள்','records':'பதிவுகள்','record':'பதிவு','values':'மதிப்புகள்','value':'மதிப்பு','data':'தரவு',
      'source':'மூலம்','dataset':'தரவுத்தொகுப்பு','date':'தேதி','time':'நேரம்','month':'மாதம்','year':'ஆண்டு','day':'நாள்','hour':'மணி',
      'index':'குறியீடு','score':'மதிப்பெண்','class':'வகுப்பு','category':'வகை','quality':'தரம்','missing':'விடுபட்ட','valid':'செல்லுபடியான',
      'range':'வரம்பு','unit':'அலகு','series':'தரவுத் தொடர்','points':'தரவு புள்ளிகள்','count':'எண்ணிக்கை','correlation':'தொடர்பு',
      'anomaly':'விலகல்','global':'உலகளாவிய','trend':'போக்கு','raw':'மூல','uploaded':'பதிவேற்றிய','grouped':'தொகுக்கப்பட்ட',
      'temperature 2m':'2 மீட்டர் உயர காற்று வெப்பநிலை','temperature 2m max':'அதிகபட்ச காற்று வெப்பநிலை','temperature 2m min':'குறைந்தபட்ச காற்று வெப்பநிலை','wind speed 10m':'10 மீட்டர் உயர காற்றின் வேகம்','relative humidity 2m':'2 மீட்டர் உயர சார்பு ஈரப்பதம்','precipitation sum':'மொத்த மழைப்பொழிவு','precipitation probability max':'அதிகபட்ச மழைப்பொழிவு நிகழ்தகவு','water level m':'நீர்மட்டம் (மீட்டர்)','temperature_2m':'2 மீட்டர் உயர காற்று வெப்பநிலை','precipitation_sum':'மொத்த மழைப்பொழிவு',
      'precipitation_probability_max':'அதிகபட்ச மழைப்பொழிவு நிகழ்தகவு','relative_humidity_2m':'2 மீட்டர் உயர சார்பு ஈரப்பதம்',
      'wind_speed_10m':'10 மீட்டர் உயர காற்றின் வேகம்','soil_temperature':'மண் வெப்பநிலை','soil_moisture':'மண் ஈரப்பதம்',
      'water_level_m':'நீர்மட்டம் (மீட்டர்)','temperature_2m_max':'அதிகபட்ச காற்று வெப்பநிலை','temperature_2m_min':'குறைந்தபட்ச காற்று வெப்பநிலை'
    },
    hi: {
      'line chart':'रेखा आलेख','bar chart':'स्तंभ आलेख','graph explanation':'ग्राफ की व्याख्या',
      'precipitation probability':'वर्षा की संभावना','relative humidity':'सापेक्ष आर्द्रता','wind speed':'हवा की गति',
      'water level':'जल स्तर','sea surface':'समुद्र की सतह','land surface':'भूमि की सतह','temperature anomaly':'तापमान विसंगति',
      'maximum temperature':'अधिकतम तापमान','minimum temperature':'न्यूनतम तापमान','daily precipitation':'दैनिक वर्षा',
      'hourly precipitation':'प्रति घंटे वर्षा','daily rainfall':'दैनिक वर्षा','cloud cover':'बादलों का आवरण',
      'forecast':'पूर्वानुमान','historical':'ऐतिहासिक','hourly':'प्रति घंटे','daily':'दैनिक','weekly':'साप्ताहिक','monthly':'मासिक',
      'yearly':'वार्षिक','annual':'वार्षिक','rainfall':'वर्षा','precipitation':'वर्षा','rain':'बारिश','probability':'संभावना',
      'temperature':'तापमान','temp':'तापमान','maximum':'अधिकतम','minimum':'न्यूनतम','max':'अधिकतम','min':'न्यूनतम',
      'average':'औसत','mean':'औसत','median':'माध्यिका','wind':'हवा','humidity':'आर्द्रता','cloud':'बादल',
      'pressure':'दबाव','surface':'सतह','land':'भूमि','river':'नदी','observed':'दर्ज किया गया','observation':'अवलोकन',
      'observations':'अवलोकन','records':'रिकॉर्ड','record':'रिकॉर्ड','values':'मान','value':'मान','data':'डेटा',
      'source':'स्रोत','dataset':'डेटासेट','date':'तारीख','time':'समय','month':'महीना','year':'वर्ष','day':'दिन','hour':'घंटा',
      'index':'सूचकांक','score':'अंक','class':'वर्ग','category':'श्रेणी','quality':'गुणवत्ता','missing':'अनुपलब्ध','valid':'मान्य',
      'range':'सीमा','unit':'इकाई','series':'डेटा श्रृंखला','points':'डेटा बिंदु','count':'संख्या','correlation':'सहसंबंध',
      'anomaly':'विसंगति','global':'वैश्विक','trend':'रुझान','raw':'मूल','uploaded':'अपलोड किया गया','grouped':'समूहित',
      'temperature 2m':'2 मीटर ऊँचाई पर हवा का तापमान','temperature 2m max':'अधिकतम वायु तापमान','temperature 2m min':'न्यूनतम वायु तापमान','wind speed 10m':'10 मीटर ऊँचाई पर हवा की गति','relative humidity 2m':'2 मीटर ऊँचाई पर सापेक्ष आर्द्रता','precipitation sum':'कुल वर्षा','precipitation probability max':'अधिकतम वर्षा संभावना','water level m':'जल स्तर (मीटर)','temperature_2m':'2 मीटर ऊँचाई पर हवा का तापमान','precipitation_sum':'कुल वर्षा',
      'precipitation_probability_max':'अधिकतम वर्षा संभावना','relative_humidity_2m':'2 मीटर ऊँचाई पर सापेक्ष आर्द्रता',
      'wind_speed_10m':'10 मीटर ऊँचाई पर हवा की गति','soil_temperature':'मिट्टी का तापमान','soil_moisture':'मिट्टी की नमी',
      'water_level_m':'जल स्तर (मीटर)','temperature_2m_max':'अधिकतम वायु तापमान','temperature_2m_min':'न्यूनतम वायु तापमान'
    }
  };
  function graphText(value) {
    let source=String(value??'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();
    if(!source)return '';
    let output=translateValue(source);
    const terms=GRAPH_TERMS[currentLanguage()];
    if(terms){
      for(const [word,translated] of Object.entries(terms).sort((a,b)=>b[0].length-a[0].length)){
        const pattern=new RegExp('(^|[^A-Za-z0-9])'+escapeRegExp(word)+'(?=$|[^A-Za-z0-9])','gi');
        output=output.replace(pattern,(_match,prefix)=>prefix+translated);
      }
    }
    return output;
  }
  function graphCategory(value) {
    const raw=String(value??'');
    const month=/^(\d{4})-(\d{2})$/.exec(raw);
    const date=/^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if(month){
      const d=new Date(Date.UTC(Number(month[1]),Number(month[2])-1,1));
      return new Intl.DateTimeFormat(languageLocale(),{month:'short',year:'numeric',timeZone:'UTC'}).format(d);
    }
    if(date){
      const d=new Date(Date.UTC(Number(date[1]),Number(date[2])-1,Number(date[3])));
      return new Intl.DateTimeFormat(languageLocale(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(d);
    }
    return graphText(raw);
  }
  function graphNumber(value) {
    return new Intl.NumberFormat(languageLocale(),{maximumFractionDigits:2}).format(Number(value));
  }
  function graphTitleFor(canvas,id) {
    const box=canvas?.parentElement;
    for(let sibling=box?.previousElementSibling;sibling;sibling=sibling.previousElementSibling){
      const heading=sibling.matches?.('h2,h3,h4')?sibling:sibling.querySelector?.('h2,h3,h4');
      if(heading?.textContent?.trim())return graphText(heading.textContent.trim());
    }
    const card=canvas?.closest('.context-card,.overview-data-card,.data-card,.chart-card,.report-card,.panel');
    const heading=card?.querySelector('h2,h3,h4');
    return graphText(heading?.textContent?.trim()||String(id||'').replace(/Chart$/,'').replace(/([a-z0-9])([A-Z])/g,'$1 $2'));
  }
  function buildChartExplanation(type,labels,datasets,title) {
    const language=currentLanguage();
    const series=(Array.isArray(datasets)?datasets:[]).map(dataset=>{
      const points=(dataset.data||[]).map((raw,index)=>({value:raw===null||raw===undefined||raw===''?null:Number(raw),index,label:labels[index]??''})).filter(point=>Number.isFinite(point.value));
      if(!points.length)return null;
      const min=points.reduce((a,b)=>b.value<a.value?b:a,points[0]);
      const max=points.reduce((a,b)=>b.value>a.value?b:a,points[0]);
      const first=points[0],last=points[points.length-1];
      const name=graphText(dataset.label||(language==='ta'?'மதிப்பு':language==='hi'?'मान':'Value'));
      const movement=last.value>first.value?'up':last.value<first.value?'down':'same';
      const direction=language==='ta'?(movement==='up'?'உயர்வு':movement==='down'?'குறைவு':'மாற்றமில்லை')
        :language==='hi'?(movement==='up'?'बढ़त':movement==='down'?'गिरावट':'कोई बदलाव नहीं')
        :(movement==='up'?'up':movement==='down'?'down':'unchanged');
      const range=graphNumber(min.value)+'–'+graphNumber(max.value);
      const endpoints=points.length>1?'; '+graphNumber(first.value)+' → '+graphNumber(last.value)+' ('+direction+')':'';
      return name+': '+range+endpoints+'.';
    }).filter(Boolean).slice(0,3);
    const totalPoints=labels.length;
    const intro=language==='ta'
      ?(title?title+' — ':'')+totalPoints+' தரவுப் புள்ளிகள்.'
      :language==='hi'
        ?(title?title+' — ':'')+totalPoints+' डेटा बिंदु।'
        :(title||'Chart')+': '+totalPoints+' data points.';
    const missing=(datasets||[]).reduce((sum,dataset)=>sum+(dataset.data||[]).filter(value=>value===null||value===undefined||value==='').length,0);
    const missingText=missing
      ?language==='ta'?missing+' மதிப்புகள் இல்லை; அவை பூஜ்யமாகக் கணக்கிடப்படவில்லை.'
        :language==='hi'?missing+' मान अनुपलब्ध हैं; उन्हें शून्य नहीं माना गया है।'
        :missing+' values missing; they are not counted as zero.'
      :'';
    const emptyText=language==='ta'?'விளக்கச் சரியான எண் மதிப்புகள் இல்லை.':language==='hi'?'समझाने के लिए मान्य संख्यात्मक डेटा नहीं है।':'No valid numeric values to explain.';
    return {intro,series:series.length?series:[emptyText],missing:missingText};
  }

  function renderChartExplanation(canvas,id,type,labels,datasets) {
    if(!canvas?.parentElement)return;
    const box=canvas.parentElement;
    box.parentElement?.querySelectorAll?.('.chart-explanation-panel').forEach(node=>{if(node.dataset.chartId===String(id))node.remove();});
    // The Overview wind sparkline is a compact decorative trend inside the hero.
    // Its long-form explanation belongs on full chart panels, never inside this small card.
    if(id==='overviewWindChart'){
      canvas.setAttribute('aria-label',graphText('Hourly wind speed trend'));
      return;
    }
    const title=graphTitleFor(canvas,id);
    const explanation=buildChartExplanation(type,labels,datasets,title);
    const panel=document.createElement('section');
    panel.className='chart-explanation-panel';
    panel.dataset.chartId=String(id);
    panel.setAttribute('aria-live','polite');
    const heading=document.createElement('strong');
    heading.textContent=graphText('Graph explanation');
    const intro=document.createElement('p');
    intro.textContent=explanation.intro;
    panel.append(heading,intro);
    explanation.series.forEach(line=>{const p=document.createElement('p');p.textContent=line;panel.append(p);});
    if(explanation.missing){const note=document.createElement('p');note.className='chart-explanation-note';note.textContent=explanation.missing;panel.append(note);}
    box.insertAdjacentElement('afterend',panel);
    canvas.setAttribute('aria-label',explanation.intro);
  }
  function localizedChartOptions(options = {}) {
    const localized={...options,locale:languageLocale()};
    if(options.scales){
      localized.scales=Object.fromEntries(Object.entries(options.scales).map(([axis,config])=>{
        if(!config||typeof config!=='object')return [axis,config];
        const title=config.title;
        const localizedTitle=title&&typeof title==='object'
          ? {...title,text:Array.isArray(title.text)?title.text.map(graphText):graphText(title.text??'')}
          : title;
        const ticks={...(config.ticks||{})};
        if(!ticks.callback&&axis!=='x')ticks.callback=value=>graphNumber(value);
        return [axis,{...config,title:localizedTitle,ticks}];
      }));
    }
    return localized;
  }

  function chart(id, type, labels, datasets, options = {}) {
    const canvas=$(id);
    if(!canvas)return null;
    const safeLabels=Array.isArray(labels)?labels.map(graphCategory):[];
    const safeDatasets=(Array.isArray(datasets)?datasets:[]).map(dataset=>{
      const values=Array.isArray(dataset.data)?dataset.data:[];
      return {
        ...dataset,
        label:dataset.label?graphText(String(dataset.label)):'',
        data:safeLabels.map((_,index)=>{
          const value=values[index];
          if(value===null||value===undefined||value==='')return null;
          const numeric=typeof datasetNumber==='function'?datasetNumber(value):Number(value);
          return Number.isFinite(numeric)?numeric:null;
        }),
        spanGaps:false
      };
    });
    const localizedOptions=localizedChartOptions(options);
    if(!window.Chart){
      renderChartSvgFallback(canvas,type,safeLabels,safeDatasets);
      renderChartExplanation(canvas,id,type,safeLabels,safeDatasets);
      return null;
    }
    if (state.charts[id]) {
      try { state.charts[id].destroy(); } catch (_) {}
      delete state.charts[id];
    }

    const hasValues = safeDatasets.some(dataset => dataset.data.some(value => Number.isFinite(value)));
    const container = canvas.parentElement;
    container?.querySelectorAll('.chart-empty-state,.chart-svg-fallback').forEach(node => node.remove());
    if (!safeLabels.length || !hasValues) {
      canvas.hidden = true;
      canvas.setAttribute('aria-hidden','true');
      canvas.style.setProperty('display','none','important');
      if (container) {
        const empty = document.createElement('div');
        empty.className = 'chart-empty-state';
        empty.setAttribute('role','status');
        empty.textContent = translateValue('No valid source values are available for this chart. Missing data is not zero.');
        container.append(empty);
      }
      renderChartExplanation(canvas,id,type,safeLabels,safeDatasets);
      return null;
    }
    canvas.hidden = false;
    canvas.removeAttribute('aria-hidden');
    canvas.style.removeProperty('display');
    const textColor = getComputedStyle(document.body).getPropertyValue('--muted').trim() || '#8799ad';
    const lineColor = getComputedStyle(document.body).getPropertyValue('--line').trim() || '#20354b';
    const baseScales = {
      x: {
        type:'category',
        grid:{display:false},
        ticks:{color:textColor,maxTicksLimit:8,autoSkip:true,maxRotation:0,minRotation:0,font:{size:10}}
      },
      y: {
        type:'linear',
        grid:{color:lineColor},
        ticks:{color:textColor,font:{size:10}},
        title:{display:false}
      }
    };
    const suppliedScales = localizedOptions.scales || {};
    const scales = {
      x:{...baseScales.x,...(suppliedScales.x || {})},
      y:{...baseScales.y,...(suppliedScales.y || {})}
    };
    Object.entries(suppliedScales).forEach(([axis, config]) => {
      if (axis !== 'x' && axis !== 'y') scales[axis] = {...config,ticks:{color:textColor,...(config.ticks || {})}};
    });
    const basePlugins = {
      legend:{
        display:safeDatasets.length > 1 || safeDatasets.some(dataset => dataset.label),
        position:'bottom',
        labels:{color:textColor,boxWidth:10,usePointStyle:true,padding:14,font:{size:10}}
      },
      tooltip:{
        enabled:true,
        mode:'index',
        intersect:false
      }
    };
    const suppliedPlugins = localizedOptions.plugins || {};
    const plugins = {
      ...basePlugins,
      ...suppliedPlugins,
      legend:{...basePlugins.legend,...(suppliedPlugins.legend || {}),labels:{...basePlugins.legend.labels,...(suppliedPlugins.legend?.labels || {})}},
      tooltip:{...basePlugins.tooltip,...(suppliedPlugins.tooltip || {}),callbacks:{...(suppliedPlugins.tooltip?.callbacks||{}),label:context=>{
        const custom=suppliedPlugins.tooltip?.callbacks?.label;
        if(typeof custom==='function'){
          const result=custom(context);
          return Array.isArray(result)?result.map(graphText):graphText(result);
        }
        const raw=context.parsed?.y??context.parsed??context.raw;
        const value=Number(raw);
        return graphText(context.dataset?.label||'Value')+': '+(Number.isFinite(value)?graphNumber(value):String(raw??''));
      }}}
    };
    const config = {
      ...localizedOptions,
      responsive:true,
      maintainAspectRatio:false,
      animation:false,
      normalized:true,
      interaction:{mode:'index',intersect:false,...(options.interaction || {})},
      plugins,
      scales,
      data:undefined
    };
    try{
      const ctx = canvas.getContext('2d');
      state.charts[id] = new Chart(ctx, {
        type:type || 'line',
        data:{labels:safeLabels,datasets:safeDatasets},
        options:config
      });
      renderChartExplanation(canvas,id,type,safeLabels,safeDatasets);
      return state.charts[id];
    }catch(error){
      console.warn('Chart.js render failed for '+id+'; using the source-value SVG fallback.',error);
      renderChartSvgFallback(canvas,type,safeLabels,safeDatasets);
      renderChartExplanation(canvas,id,type,safeLabels,safeDatasets);
      return null;
    }
  }
  function renderChartsForPage() {
    const weather = state.weather;
    if (!weather) return;
    const hourly = weather.hourly || {};
    const daily = weather.daily || {};
    const nowIndex = currentHourlyIndex(weather);
    const hourStart = Math.max(0, nowIndex - 12);
    const hourEnd = Math.min((hourly.time || []).length, nowIndex + 48);
    const hourTimes = (hourly.time || []).slice(hourStart, hourEnd);
    const hourLabels = hourlyAxisLabels(hourTimes);
    const forecastHorizon = state.page === 'Weather' && [7,14].includes(Number(state.settings.forecastDays)) ? Number(state.settings.forecastDays) : 7;
    const futureIndices = dailyForecastIndices(daily, forecastHorizon);
    const futureLabels = dailyAxisLabels(daily, futureIndices);
    const valueAt = (key, index) => daily[key]?.[index] ?? null;

    if (state.page === 'Overview') {
      chart('overviewChart','line',hourLabels,[{
        label:tr('Temperature (°C)'),
        data:(hourly.temperature_2m || []).slice(hourStart,hourEnd),
        borderColor:'#d6edf4',
        backgroundColor:'rgba(146,207,222,.12)',
        fill:true,
        tension:.18,
        pointRadius:0,
        borderWidth:2
      }],{
        plugins:{legend:{display:false}},
        scales:{y:{title:{display:true,text:'Temperature (°C)'}}}
      });
      chart('overviewWindChart','line',hourLabels,[{
        label:tr('Wind speed (km/h)'),
        data:(hourly.wind_speed_10m || []).slice(hourStart,hourEnd),
        borderColor:'#ffffff',
        backgroundColor:'rgba(255,255,255,.08)',
        fill:true,
        tension:.18,
        pointRadius:0,
        borderWidth:2
      }],{
        plugins:{legend:{display:false}},
        scales:{x:{display:false},y:{display:false}}
      });
      chart('overviewRain7Chart','bar',futureLabels,[{
        label:tr('Daily rainfall (mm)'),
        data:futureIndices.map(i=>valueAt('rain_sum',i) ?? valueAt('precipitation_sum',i)),
        backgroundColor:'rgba(53,169,213,.62)',borderColor:'#35a9d5',borderWidth:1,borderRadius:5
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:tr('Daily rainfall (mm)')}}}});
    }

    if (state.page === 'Weather') {
      chart('weatherChart','line',hourLabels,[
        {label:'Temperature (°C)',data:(hourly.temperature_2m || []).slice(hourStart,hourEnd),borderColor:'#35c8e5',tension:.18,pointRadius:0,borderWidth:2,yAxisID:'yTemp'},
        {label:'Wind speed (km/h)',data:(hourly.wind_speed_10m || []).slice(hourStart,hourEnd),borderColor:'#e5a13b',tension:.18,pointRadius:0,borderWidth:2,yAxisID:'yWind'}
      ],{
        scales:{
          yTemp:{type:'linear',position:'left',title:{display:true,text:'Temperature (°C)'},grid:{color:lineColorOrDefault()},ticks:{color:'#90a4b8'}},
          yWind:{type:'linear',position:'right',beginAtZero:true,title:{display:true,text:'Wind speed (km/h)'},grid:{drawOnChartArea:false},ticks:{color:'#e5a13b'}}
        }
      });
      chart('forecastOutlookChart','line',futureLabels,[
        {label:tr('Minimum temperature (°C)'),data:futureIndices.map(i=>valueAt('temperature_2m_min',i)),borderColor:'#35c8e5',backgroundColor:'rgba(53,200,229,.08)',fill:false,tension:.15,pointRadius:3,borderWidth:2},
        {label:tr('Maximum temperature (°C)'),data:futureIndices.map(i=>valueAt('temperature_2m_max',i)),borderColor:'#f4ad62',backgroundColor:'rgba(244,173,98,.08)',fill:'-1',tension:.15,pointRadius:3,borderWidth:2}
      ],{scales:{y:{title:{display:true,text:'Temperature (°C)'}}}});
      chart('forecastRainChart','bar',futureLabels,[{
        label:tr('Daily precipitation total (mm)'),
        data:futureIndices.map(i=>valueAt('precipitation_sum',i)),
        backgroundColor:'rgba(53,169,213,.58)',
        borderColor:'#35a9d5',
        borderWidth:1,
        borderRadius:4
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Rainfall (mm)'}}}});
      chart('forecastProbabilityChart','line',futureLabels,[{
        label:tr('Maximum precipitation probability (%)'),
        data:futureIndices.map(i=>valueAt('precipitation_probability_max',i)),
        borderColor:'#70d6b1',
        backgroundColor:'rgba(112,214,177,.12)',
        fill:true,
        tension:.15,
        pointRadius:3,
        borderWidth:2
      }],{scales:{y:{beginAtZero:true,min:0,max:100,title:{display:true,text:'Probability (%)'}}}});
      chart('forecastWindChart','line',futureLabels,[{
        label:tr('Maximum wind speed (km/h)'),
        data:futureIndices.map(i=>valueAt('wind_speed_10m_max',i)),
        borderColor:'#e5a13b',
        backgroundColor:'rgba(229,161,59,.10)',
        fill:true,
        tension:.15,
        pointRadius:3,
        borderWidth:2
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Wind speed (km/h)'}}}});
    }

    if (state.page === 'Rainfall') {
      chart('rainHourChart','bar',hourLabels,[{
        label:tr('Hourly rainfall · preceding-hour total (mm)'),
        data:(hourly.rain || hourly.precipitation || []).slice(hourStart,hourEnd),
        backgroundColor:'rgba(40,189,224,.62)',
        borderColor:'#28bde0',
        borderWidth:1
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Rainfall (mm)'}}}});
      chart('rainDayChart','bar',futureLabels,[{
        label:'Daily rain-only total (mm)',
        data:futureIndices.map(i=>valueAt('rain_sum',i) ?? valueAt('precipitation_sum',i)), 
        backgroundColor:'rgba(229,161,59,.62)',
        borderColor:'#e5a13b',
        borderWidth:1
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Daily rainfall (mm)'}}}});
    }

    if (state.page === 'Ocean & Tsunami' && state.ocean?.hourly) {
      const marine = state.ocean.hourly;
      const marineCurrentTime=state.ocean.current?.time||'';
      const localMarineHour=new Intl.DateTimeFormat('en-CA',{timeZone:state.ocean.timezone||state.weather?.timezone||'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).format(new Date()).replace(', ','T');
      const marineStartFound=(marine.time||[]).findIndex(time=>time>=(marineCurrentTime||localMarineHour));
      const marineStart=marineStartFound>=0?marineStartFound:0;
      const marineTimes = (marine.time || []).slice(marineStart,marineStart+48);
      const marineEnd=marineStart+marineTimes.length;
      const marineLabels = hourlyAxisLabels(marineTimes);
      const marineSlice=key=>(marine[key]||[]).slice(marineStart,marineEnd);
      chart('oceanWaveChart','line',marineLabels,[
        {label:'Significant wave height (m)',data:marineSlice('wave_height'),borderColor:'#35c6e5',tension:.16,pointRadius:0,borderWidth:2},
        {label:'Wind-wave height (m)',data:marineSlice('wind_wave_height'),borderColor:'#e6a64b',tension:.16,pointRadius:0,borderWidth:2},
        {label:'Primary swell height (m)',data:marineSlice('swell_wave_height'),borderColor:'#65d5b2',tension:.16,pointRadius:0,borderWidth:2},
        {label:'Secondary swell height (m)',data:marineSlice('secondary_swell_wave_height'),borderColor:'#ad91e8',tension:.16,pointRadius:0,borderWidth:2}
      ],{scales:{y:{beginAtZero:true,title:{display:true,text:'Wave height (m)'}}}});
      chart('oceanTideChart','line',marineLabels,[
        {label:'Sea level incl. tide (m MSL)',data:marineSlice('sea_level_height_msl'),borderColor:'#65d5b2',tension:.16,pointRadius:0,borderWidth:2},
        {label:'Inverted-barometer contribution (m)',data:marineSlice('invert_barometer_height'),borderColor:'#e6a64b',tension:.16,pointRadius:0,borderWidth:2}
      ],{scales:{y:{title:{display:true,text:'Height (m)'}}}});
      chart('oceanSstChart','line',marineLabels,[{
        label:'Sea-surface temperature (°C)',
        data:marineSlice('sea_surface_temperature'),
        borderColor:'#f4ad62',
        backgroundColor:'rgba(244,173,98,.12)',
        fill:true,
        tension:0,
        pointRadius:0,
        borderWidth:2
      }],{scales:{y:{title:{display:true,text:'Sea-surface temperature (°C)'}}}});
    }

    if (state.page === 'Flood Intelligence') {
      chart('floodChart','bar',['Previous 24 hours','Next 72-hour forecast'],[{
        label:'Gridded precipitation (mm) · recent estimate / forecast',
        data:[state.alertMetrics.pastRain,state.alertMetrics.nextRain],
        backgroundColor:['rgba(39,182,216,.65)','rgba(229,161,59,.65)'],
        borderColor:['#27b6d8','#e5a13b'],
        borderWidth:1
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Accumulated precipitation (mm)'}}}});
    }

    if (state.page === 'Air Quality' && state.airQuality?.hourly) {
      const aq=state.airQuality.hourly;
      const start=Math.max(0,(aq.time||[]).findIndex(value=>value>=((state.airQuality.current?.time)||'')));
      const end=Math.min((aq.time||[]).length,start+48);
      const labels=hourlyAxisLabels((aq.time||[]).slice(start,end));
      chart('airQualityHourlyChart','line',labels,[
        {label:'PM2.5 (µg/m³)',data:(aq.pm2_5||[]).slice(start,end),borderColor:'#e5a13b',pointRadius:0,tension:.16},
        {label:'PM10 (µg/m³)',data:(aq.pm10||[]).slice(start,end),borderColor:'#35c8e5',pointRadius:0,tension:.16}
      ],{scales:{y:{beginAtZero:true,title:{display:true,text:'Modelled concentration (µg/m³)'}}}});
    }

    if (state.page === 'Climate Analytics') {
      chart('climateTempChart','line',futureLabels,[
        {label:'Minimum temperature (°C)',data:futureIndices.map(i=>valueAt('temperature_2m_min',i)),borderColor:'#2bb9e0',tension:.16,pointRadius:3,borderWidth:2},
        {label:'Maximum temperature (°C)',data:futureIndices.map(i=>valueAt('temperature_2m_max',i)),borderColor:'#f1a342',tension:.16,pointRadius:3,borderWidth:2}
      ],{scales:{y:{title:{display:true,text:'Temperature (°C)'}}}});
      chart('climateRainChart','bar',futureLabels,[{
        label:'Daily precipitation (mm)',
        data:futureIndices.map(i=>valueAt('precipitation_sum',i)),
        backgroundColor:'rgba(35,158,196,.58)',
        borderColor:'#239ec4',
        borderWidth:1
      }],{scales:{y:{beginAtZero:true,title:{display:true,text:'Precipitation (mm)'}}}});
    }
  }
  function lineColorOrDefault() {
    return getComputedStyle(document.body).getPropertyValue('--line').trim() || '#20354b';
  }
  function bindPageEvents() {
    if(!state.studentPlusAccess&&STUDENT_PLAN_FEATURE_PAGES.has(state.page)){
      document.querySelectorAll('[data-go]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.go)));
      document.querySelectorAll('[data-plan-copy]').forEach(button=>button.addEventListener('click',()=>copyPlanRequest(button.dataset.planCopy)));
      $('ownerPreviewGoogleSignIn')?.addEventListener('click',startOwnerPreviewGoogleSignIn);
      $('ownerPreviewGoogleSignOut')?.addEventListener('click',signOutOwnerPreview);
      return;
    }
    $('refreshGlobal')?.addEventListener('click',()=>state.page==='Global Intelligence'?loadGlobalIntelligenceFeeds(true):refreshLocationData(false));
    $('refreshOverview')?.addEventListener('click',()=>refreshLocationData(false));
    $('welcomeUseLocation')?.addEventListener('click',()=>{
      const button=$('welcomeUseLocation');
      if(!navigator.geolocation){statusToast('This browser does not support location access. Chennai remains selected.',true);return;}
      button.disabled=true;button.textContent='Finding your location…';
      navigator.geolocation.getCurrentPosition(position=>{
        button.disabled=false;button.textContent='◎ Use my location';
        refreshLocationData(false,{name:'My location',lat:position.coords.latitude,lon:position.coords.longitude});
      },error=>{
        button.disabled=false;button.textContent='◎ Use my location';
        console.warn('FORECASTRA location request failed:',error);
        statusToast('Location could not be accessed. Chennai remains selected.',true);
      },{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
    });
    document.querySelector('[data-welcome-dismiss]')?.addEventListener('click',()=>{
      try { localStorage.setItem('forecastraWelcomeDismissedV1','true'); } catch (_) {}
      $('welcomeOnboarding')?.remove();
    });
    $('refreshWeatherForecast')?.addEventListener('click',()=>refreshLocationData(false));
    $('refreshForecastArchive')?.addEventListener('click',()=>captureForecastArchive());
    if (state.page === 'Forecast Validation Centre') {
      $('refreshValidation')?.addEventListener('click', loadForecastValidation);
      loadForecastValidation();
    }
    document.querySelectorAll('[data-forecast-days]').forEach(button=>button.addEventListener('click',async()=>{
      const requested=Number(button.dataset.forecastDays);
      if(![7,14].includes(requested)||requested===Number(state.settings.forecastDays))return;
      const previous=state.settings.forecastDays;
      state.settings.forecastDays=requested;
      document.querySelectorAll('[data-forecast-days]').forEach(item=>item.disabled=true);
      button.textContent='Loading…';
      try{
        await loadWeather();
        localStorage.setItem('forecastraSettings',JSON.stringify(state.settings));
        renderPage();
        statusToast(`${requested}-day forecast loaded for ${state.location.name}.`);
      }catch(error){
        state.settings.forecastDays=previous;
        state.weatherRefreshError=error?.message||'Forecast refresh failed';
        renderPage();
        statusToast(`Could not load the ${requested}-day forecast: ${state.weatherRefreshError}`,true);
      }
    }));
    $('refreshProviders')?.addEventListener('click',refreshAdditionalWeatherProviders);
    $('refreshWeatherProviders')?.addEventListener('click',refreshAdditionalWeatherProviders);
    $('refreshOcean')?.addEventListener('click',loadOceanData);
    if (state.page === 'Thermal Satellite') {
      initThermalMap();
      $('applyThermalLayer')?.addEventListener('click', applyThermalLayer);
      $('thermalDate')?.addEventListener('change', applyThermalLayer);
      $('thermalMapContext')?.addEventListener('change', applyThermalLayer);
      $('thermalOpacity')?.addEventListener('input', event => {
        const value=Number(event.target.value||40);
        const label=$('thermalOpacityValue');
        if(label)label.textContent=value+'%';
        state.thermalOverlay?.setOpacity(value/100);
      });
      $('thermalAuxOpacity')?.addEventListener('input',event=>{
        const value=Number(event.target.value||70),label=$('thermalAuxOpacityValue');
        if(label)label.textContent=value+'%';
        Object.values(state.thermalAuxiliaryLayers||{}).forEach(layer=>layer?.setOpacity(value/100));
      });
      $('refreshThermalViewer')?.addEventListener('click', applyThermalLayer);
      $('centerThermalWorld')?.addEventListener('click', () => state.thermalMap?.setView([18,0],2));
    $('centerThermalIndia')?.addEventListener('click', () => state.thermalMap?.setView([20.5937,78.9629],5));
      $('centerThermalSelected')?.addEventListener('click', () => {
        if (!state.thermalMap) return;
        state.thermalMap.setView([state.location.lat,state.location.lon],7);
        state.thermalLocationMarker?.setLatLng([state.location.lat,state.location.lon]);
        state.thermalLocationMarker?.bindPopup('Selected FORECASTRA location').openPopup();
      });
    }
    $('openEarthBtn')?.addEventListener('click',()=>navigate('3D Earth'));
    $('refreshWaterloggingObservations')?.addEventListener('click',async()=>{const button=$('refreshWaterloggingObservations');if(button){button.disabled=true;button.textContent='Refreshing…';}try{await loadWeather();await loadSelectedLocationImpact();await loadWaterloggingStreetLens(true);statusToast('Street map and selected-location observations refreshed.');}catch(error){statusToast('Could not refresh all location observations: '+(error?.message||'unknown error'),true);}finally{if(button){button.disabled=false;button.textContent='↻  Refresh observations';}}});
    $('layersBtn')?.addEventListener('click',()=>{
      const panel=$('globeLayersPanel'),button=$('layersBtn');
      if(!panel)return;
      panel.hidden=!panel.hidden;
      button?.setAttribute('aria-expanded',String(!panel.hidden));
    });
    $('closeGlobeLayers')?.addEventListener('click',()=>{
      const panel=$('globeLayersPanel');
      if(panel)panel.hidden=true;
      $('layersBtn')?.setAttribute('aria-expanded','false');
    });
    document.querySelectorAll('input[data-globe-layer]').forEach(input=>{
      input.addEventListener('change',()=>toggleGlobeLayer(input.dataset.globeLayer,input.checked));
    });
    syncGlobeLayerPanel();
    $('flySelected')?.addEventListener('click',flyGlobeToLocation);
    $('useMyLocation')?.addEventListener('click',()=>{
      const button=$('useMyLocation');
      if(!navigator.geolocation){statusToast('This browser does not support location access.',true);return;}
      button.disabled=true;button.textContent='◎ Requesting location permission…';
      navigator.geolocation.getCurrentPosition(position=>{
        button.disabled=false;button.textContent='◎ Use my location';
        selectGlobeLocation(position.coords.latitude,position.coords.longitude,position.coords.accuracy);
      },error=>{
        button.disabled=false;button.textContent='◎ Use my location';
        const message=error.code===1?'Location permission was not granted. You can still select a point on the globe or enter coordinates manually.':error.code===3?'Location request timed out. Try again or select a point manually.':'Current location is unavailable. You can still select a point on the globe or enter coordinates manually.';
        statusToast(message,true);
      },{enableHighAccuracy:true,timeout:15000,maximumAge:30000});
    });
    $('historyEnd')?.addEventListener('change',()=>{ if($('historyStart')) $('historyStart').max=$('historyEnd').value; });
    $('loadHistory')?.addEventListener('click',loadHistoricalPage);
    $('refreshHistoricalCatalog')?.addEventListener('click',loadHistoricalCatalog);
    $('refreshTopicArchive')?.addEventListener('click',()=>loadHistoricalTopic(state.page));
    $('loadTopicDaily')?.addEventListener('click',loadTopicDailyComparison);
    $('openFullHistoricalArchive')?.addEventListener('click',()=>navigate('Historical Explorer'));
    if (HISTORICAL_TOPIC_CONFIG[state.page]) loadHistoricalTopic(state.page);
    if(state.page==='Air Quality'){
      const key=state.location.lat.toFixed(4)+','+state.location.lon.toFixed(4);
      if(state.airQualityLocationKey!==key)loadAirQuality();
      $('refreshAirQuality')?.addEventListener('click',()=>loadAirQuality(true));
    }
    if (state.page === 'Thermal Satellite') loadThermalArchiveRecords();
    $('historicalCatalogSearch')?.addEventListener('input',renderHistoricalCatalog);
    $('historicalCatalogFilter')?.addEventListener('change',renderHistoricalCatalog);
    $('verifyGistempAccess')?.addEventListener('click',verifyGistempProvider);
    $('loadGistempSeries')?.addEventListener('click',loadGistempObservations);
    if (state.page === 'Historical Explorer') { loadHistoricalCatalog(); loadGistempObservations(); }
    $('loadVisualHistory')?.addEventListener('click',loadVisualCrossingHistory);
    const datasetInput=$('dataFile'),uploadZone=document.querySelector('.upload-zone');
    datasetInput?.addEventListener('change',handleDatasetUpload);
    $('chooseDatasetFile')?.addEventListener('click',()=>datasetInput?.click());
    if(uploadZone&&datasetInput){
      ['dragenter','dragover'].forEach(type=>uploadZone.addEventListener(type,event=>{event.preventDefault();uploadZone.classList.add('is-dragging');}));
      ['dragleave','dragend'].forEach(type=>uploadZone.addEventListener(type,event=>{event.preventDefault();uploadZone.classList.remove('is-dragging');}));
      uploadZone.addEventListener('drop',event=>{event.preventDefault();uploadZone.classList.remove('is-dragging');const file=event.dataTransfer?.files?.[0];if(!file)return;try{const transfer=new DataTransfer();transfer.items.add(file);datasetInput.files=transfer.files;datasetInput.dispatchEvent(new Event('change',{bubbles:true}));}catch(error){statusToast('Could not read the dropped file. Use Choose a file instead.',true);}});
    }
    if(state.page==='Data Laboratory'){
      $('refreshScienceReadiness')?.addEventListener('click',loadScienceReadiness);
      loadScienceReadiness();
      $('refreshDatasetRegistry')?.addEventListener('click',loadDatasetRegistry);
      $('datasetTopicFilter')?.addEventListener('change',renderDatasetRegistry);
      $('datasetIntegrationFilter')?.addEventListener('change',renderDatasetRegistry);
      $('importWorldPopExposure')?.addEventListener('click',importWorldPopExposure);
      $('importSoilGridsSamples')?.addEventListener('click',importSoilGridsSamples);
      loadDatasetRegistry();
    }
    if(state.page==='Research Projects'&&state.ownerPreviewAccess)bindStudentResearchWorkspaceEvents();
    if(state.page==='College Workspace'&&state.ownerPreviewAccess)bindCollegeWorkspaceEvents();
    document.querySelectorAll('[data-open-workspace]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.openWorkspace==='college'?'College Workspace':'Research Projects')));
    $('ownerPreviewGoogleSignIn')?.addEventListener('click',startOwnerPreviewGoogleSignIn);
    $('ownerPreviewGoogleSignOut')?.addEventListener('click',signOutOwnerPreview);
    document.querySelectorAll('[data-plan-copy]').forEach(button=>button.addEventListener('click',()=>copyPlanRequest(button.dataset.planCopy)));
    $('exportJson')?.addEventListener('click',()=>{if(consumeFreeDailyLimit('reportExports',FREE_DAILY_LIMITS.reportExports,'report exports'))exportJSONReport();});
    $('exportCsv')?.addEventListener('click',()=>{if(consumeFreeDailyLimit('reportExports',FREE_DAILY_LIMITS.reportExports,'report exports'))exportForecastCSV();});
    $('printReport')?.addEventListener('click',()=>{if(consumeFreeDailyLimit('reportExports',FREE_DAILY_LIMITS.reportExports,'report exports'))window.print();});
    $('refreshHealth')?.addEventListener('click',refreshHealthStatus);
    $('testGroqModels')?.addEventListener('click',testGroqModels);
    $('lightSetting')?.addEventListener('change',event=>document.body.classList.toggle('light',event.target.checked));
    $('saveSettings')?.addEventListener('click',saveSettings);
    if(state.page==='Flood Intelligence') loadFloodDatabase();
    if(state.page==='Notification' && !state.officialWarningsLoading){
      state.officialWarningsLoading=true;
      loadOfficialWarningsForNotifications().finally(()=>{state.officialWarningsLoading=false;});
    }
    if(state.page==='Notification'){
      updateBrowserNotificationControls();
      refreshPushStatus();
      $('toggleBrowserNotifications')?.addEventListener('click',toggleBrowserNotifications);
      $('testPushNotification')?.addEventListener('click',sendPushTest);
      $('savePushPreferences')?.addEventListener('click',updatePushPreferences);
      $('refreshPushStatus')?.addEventListener('click',refreshPushStatus);
      $('clearAllNotifications')?.addEventListener('click',()=>{
        if(!confirm('Clear all notifications currently displayed in FORECASTRA on this browser? Source records and browser/device notification history will not be deleted.'))return;
        clearDisplayedOfficialNotifications();
      });
      $('refreshIndiaWarnings')?.addEventListener('click',async()=>{
        const button=$('refreshIndiaWarnings');if(button){button.disabled=true;button.textContent='Refreshing…';}
        await refreshIndiaOfficialWarnings(true);
        await loadOfficialWarningsForNotifications();
        if(button){button.disabled=false;button.textContent='↻ Refresh official records';}
      });
    }
    if(state.page==='Disaster Monitoring'){
      $('refreshOfficialHazards')?.addEventListener('click',async()=>{
        const button=$('refreshOfficialHazards');if(button){button.disabled=true;button.textContent='Checking official source…';}
        await refreshIndiaOfficialWarnings(true);
        await loadOfficialWarningsForNotifications();
        renderDisasterOfficialAlerts();
        if(button){button.disabled=false;button.textContent='↻ Refresh official alerts';}
      });
      $('refreshHazards')?.addEventListener('click',loadMultiHazards);
      $('disasterHazardFilter')?.addEventListener('change',renderDisasterEvents);
      $('disasterSeverityFilter')?.addEventListener('change',renderDisasterEvents);
      renderDisasterOfficialAlerts();
      if(state.hazardFetchedAt)renderDisasterEvents();
      if(!state.officialWarningsLoading){
        state.officialWarningsLoading=true;
        loadOfficialWarningsForNotifications().finally(()=>{state.officialWarningsLoading=false;});
      }
      $('loadHazardHistory')?.addEventListener('click',()=>{state.hazardFrom=$('hazardFrom')?.value;state.hazardTo=$('hazardTo')?.value;loadMultiHazards();});
      if(!state.hazardFetchedAt)loadMultiHazards();
    }
    if(state.page==='Cyclone Tracking'){
      $('refreshCyclone')?.addEventListener('click',()=>loadCycloneIntel('current'));
      $('cycloneCurrent')?.addEventListener('click',()=>{state.cycloneMode='current';renderPage();loadCycloneIntel('current');});
      $('cycloneHistory')?.addEventListener('click',()=>{state.cycloneMode='history';renderPage();loadCycloneIntel('history');});
      $('runCycloneSearch')?.addEventListener('click',()=>{state.cycloneFrom=$('cycloneFrom')?.value;state.cycloneTo=$('cycloneTo')?.value;loadCycloneIntel(state.cycloneMode);});
      if(!state.cycloneFetchedAt)loadCycloneIntel('current');
      else drawCycloneEntities();
    }
    $('aiVoiceSelect')?.addEventListener('change',event=>{state.settings.speechVoice=event.target.value;localStorage.setItem('forecastraSettings',JSON.stringify(state.settings));refreshAiVoiceSelector();});
    $('testAiVoice')?.addEventListener('click',()=>{
      const sample=currentLanguage()==='ta'
        ? 'வணக்கம். நான் FORECASTRA ஆராய்ச்சி AI. சுற்றுச்சூழல் தரவைத் தெளிவாகவும் எளிமையாகவும் விளக்குவேன்.'
        : currentLanguage()==='hi'
        ? 'नमस्कार। मैं FORECASTRA अनुसंधान AI हूँ। मैं पर्यावरणीय डेटा को स्पष्ट और सरल भाषा में समझाऊँगा।'
        : 'Hello. I am FORECASTRA Research AI. I will explain environmental data clearly in natural English.';
      speakAnswer(sample);voiceStatus('Playing a voice sample…');
    });
    refreshAiVoiceSelector();
    if(window.speechSynthesis)window.speechSynthesis.onvoiceschanged=refreshAiVoiceSelector;
    $('autoSpeakSetting')?.addEventListener('change',event=>state.settings.autoSpeak=event.target.checked);
    $('voiceSetting')?.addEventListener('change',event=>state.settings.voice=event.target.checked);
    $('researchHistoryToggle')?.addEventListener('click',()=>{
      const panel=$('researchHistoryPanel'),button=$('researchHistoryToggle');
      if(!panel||!button)return;
      const opening=panel.hidden;
      renderChatHistory();
      panel.hidden=!opening;
      panel.setAttribute('aria-hidden',String(!opening));
      button.setAttribute('aria-expanded',String(opening));
      button.classList.toggle('active',opening);
    });
    $('closeResearchHistory')?.addEventListener('click',()=>{
      const panel=$('researchHistoryPanel'),button=$('researchHistoryToggle');
      if(panel){panel.hidden=true;panel.setAttribute('aria-hidden','true');}
      if(button){button.setAttribute('aria-expanded','false');button.classList.remove('active');}
    });
    const depthSelect=$('aiResponseDepth');
    if(depthSelect){depthSelect.value=state.responseDepth||'standard';depthSelect.addEventListener('change',()=>{state.responseDepth=['concise','standard','deep'].includes(depthSelect.value)?depthSelect.value:'standard';});}
    $('chatForm')?.addEventListener('submit',event=>{event.preventDefault();sendAIMessage();});
    $('chatInput')?.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendAIMessage();}});
    $('chatInput')?.addEventListener('input',event=>{event.target.style.height='auto';event.target.style.height=Math.min(event.target.scrollHeight,140)+'px';});
    $('micButton')?.addEventListener('click',()=>{if(state.listening)stopListening();else startListening(false);});
    $('talkButton')?.addEventListener('click',toggleTalkMode);
    document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>{ $('chatInput').value=button.dataset.prompt; sendAIMessage(); }));
    document.querySelector('[data-start-talk]')?.addEventListener('click',toggleTalkMode);
  }
  function navigate(page) {
    if (!['Overview','Waterlogging & Stagnant Water','Traffic Impact','Global Intelligence','Event Intelligence','Weather Radar','Ensemble Forecasting','Weather Station Network','Flood Inundation Mapping','Landslide Susceptibility Screening','River Intelligence','Multi-Hazard Interaction','Forecast Validation Centre','Infrastructure Intelligence','Environmental Digital Twin','What-If Scenario Lab','Interactive Timeline','Scientific Reports','3D Earth','Weather','Rainfall','Flood Intelligence','Cyclone Tracking','Ocean & Tsunami','Thermal Satellite','Climate Analytics','Disaster Monitoring','Historical Explorer','Research AI','Research Projects','College Workspace','Data Laboratory','Reports','Plans & Access','Notification','API Management','Settings'].includes(page)) return;
    state.page=page; renderPage();
    $('sidebar').classList.remove('open'); $('mobileScrim').classList.remove('show');
    document.body.classList.toggle('collapsed',localStorage.getItem('forecastraNavCollapsed')==='true');
  }
  async function loadVisualCrossingHistory(){
    const output=$('visualHistoryOutput');if(!output)return;
    output.innerHTML='<div class="info-strip">Loading Visual Crossing history…</div>';
    try{
      const data=await getJSON(`/api/vc?lat=${state.location.lat}&lon=${state.location.lon}&start=last30days`);
      const days=data.days||[];
      if(!days.length)throw new Error('The provider returned no daily records.');
      const rows=days.map(day=>`<tr><td>${escapeHTML(day.datetime)}</td><td>${num(day.tempmin)}°C</td><td>${num(day.tempmax)}°C</td><td>${num(day.precip)} mm</td><td>${num(day.windspeed)} km/h</td></tr>`).join('');
      output.innerHTML=`${panel('VISUAL CROSSING · LAST 30 DAYS','Provider daily history · separate from Open-Meteo forecast',`<div class="chart-box"><canvas id="visualHistoryChart"></canvas></div><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>DATE</th><th>MIN TEMP</th><th>MAX TEMP</th><th>PRECIPITATION</th><th>WIND</th></tr></thead><tbody>${rows}</tbody></table></div>`)}`;
      chart('visualHistoryChart','line',days.map(day=>day.datetime.slice(5)),[{label:'Precipitation mm',data:days.map(day=>day.precip),borderColor:'#2abbdc',yAxisID:'y'},{label:'Maximum temperature °C',data:days.map(day=>day.tempmax),borderColor:'#ed9f3b',yAxisID:'y1'}],{scales:{y:{ticks:{color:'#90a4b8'},grid:{color:'#20354b'}},y1:{position:'right',ticks:{color:'#90a4b8'},grid:{drawOnChartArea:false}},x:{ticks:{color:'#90a4b8',maxTicksLimit:8},grid:{color:'#20354b'}}}});
    }catch(error){output.innerHTML=`<div class="info-strip warning-strip">Visual Crossing history unavailable: ${escapeHTML(error.message)}. Configure VISUAL_CROSSING_KEY in Supabase Edge Function secrets.</div>`;}
  }
  async function loadHistoricalPage() {
    const start=$('historyStart')?.value,end=$('historyEnd')?.value;
    if(!start||!end||start>end){statusToast('Choose a valid start and end date.',true);return;}
    if(!consumeFreeDailyLimit('historicalQueries',FREE_DAILY_LIMITS.historicalQueries,'historical archive queries'))return;
    const output=$('historyOutput'); if(output) output.innerHTML='<div class="info-strip">Loading historical weather data…</div>';
    try {
      const data=await loadArchive(start,end); state.archive=data;
      const rows=data.daily.time.map((date,i)=>`<tr><td>${date}</td><td>${num(data.daily.temperature_2m_min[i])}°C</td><td>${num(data.daily.temperature_2m_max[i])}°C</td><td>${num(data.daily.precipitation_sum[i])} mm</td></tr>`).join('');
      output.innerHTML=`${panel('HISTORICAL DAILY WEATHER',`${start} to ${end} · Open-Meteo Archive API`,`<div class="chart-box"><canvas id="historyChart"></canvas></div><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>DATE</th><th>MIN TEMP</th><th>MAX TEMP</th><th>PRECIPITATION</th></tr></thead><tbody>${rows}</tbody></table></div>`)}`;
      chart('historyChart','line',data.daily.time,[{label:'Min °C',data:data.daily.temperature_2m_min,borderColor:'#26bfe3',pointRadius:0},{label:'Max °C',data:data.daily.temperature_2m_max,borderColor:'#e5a33d',pointRadius:0}]);
    } catch(error){output.innerHTML=`<div class="info-strip warning-strip">Historical query failed: ${escapeHTML(error.message)}</div>`;}
  }
  function datasetCellValue(value) {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value).trim();
  }
  function datasetNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'string' && !value.trim()) return null;
    const parsed = typeof value === 'number' ? value : Number(String(value).replace(/,/g,'').trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  function datasetQuantile(sorted, q) {
    if (!sorted.length) return null;
    const position = (sorted.length - 1) * q, lower = Math.floor(position), upper = Math.ceil(position);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
  }
  function identifyWeatherReport(text,name) {
    const t=String(text||'').toLowerCase();
    const rules=[
      ['Official weather warning / advisory',/\b(warning|watch|advisory|alert|red alert|orange alert|yellow alert)\b/],
      ['Cyclone / tropical system bulletin',/\b(cyclone|tropical storm|deep depression|depression|low pressure area|track forecast)\b/],
      ['Rainfall / precipitation report',/\b(rainfall|precipitation|heavy rain|rain amount)\b/],
      ['Weather forecast / outlook',/\b(forecast|outlook|expected|likely|chance of rain)\b/],
      ['Weather observation / station report',/\b(observed|observation|weather station|station id|measured)\b/],
      ['Climate / historical weather report',/\b(climate|historical|climatology|long.term average|monthly average)\b/],
      ['Satellite / radar weather product',/\b(satellite|radar|reflectivity|infrared imagery|cloud top)\b/],
      ['Numerical weather prediction model output',/\b(gfs|ecmwf|wrf|numerical weather prediction|model run|forecast hour|ensemble)\b/]
    ];
    const matched=rules.filter(x=>x[1].test(t)).map(x=>x[0]),has=re=>re.test(t),findings=[];
    if(has(/\b(rainfall|precipitation|rain|mm)\b/))findings.push('Rainfall information: check the amount and accumulation period (hourly, 24-hour or multi-day).');
    if(has(/\b(temp|temperature|celsius|fahrenheit|°c|°f)\b/))findings.push('Temperature information: identify minimum, maximum or current readings and confirm the unit.');
    if(has(/\b(wind|gust|knots|km\/h|m\/s)\b/))findings.push('Wind information: sustained wind and gusts differ; check units and averaging period.');
    if(has(/\b(humidity|dew point)\b/))findings.push('Moisture information: humidity and dew point describe moisture in the air.');
    if(has(/\b(pressure|hpa|millibar)\b/))findings.push('Atmospheric pressure: trends provide context but do not alone confirm a cyclone or its impacts.');
    if(has(/\b(thunderstorm|lightning|squall|hail)\b/))findings.push('Thunderstorm-related hazards are mentioned; check affected areas and validity.');
    if(has(/\b(warning|watch|advisory|alert)\b/))findings.push('Warning language is present. Verify issuing authority, issue time, affected locations and expiry.');
    const dates=[...new Set((String(text).match(/\b(?:20\d{2}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]20\d{2})\b/g)||[]))].slice(0,10);
    const units=[...new Set((String(text).match(/\b(?:°C|°F|mm|cm|km\/h|m\/s|knots?|hPa|mb|%)\b/gi)||[]).map(x=>x.toUpperCase()))];
    return {name,kind:matched.length?matched.join(' · '):'Weather-related document — exact report type uncertain',matched,findings,dates,units,excerpt:String(text).slice(0,18000),length:String(text).length};
  }
  async function readWeatherDocument(file) {
    if(/\.txt$/i.test(file.name))return await file.text();
    if(!window.pdfjsLib)throw new Error('PDF reader failed to load. Refresh the page and try again.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,pages=[];
    for(let n=1;n<=Math.min(pdf.numPages,60);n++){const page=await pdf.getPage(n),content=await page.getTextContent();pages.push(content.items.map(item=>item.str||'').join(' '));}
    const result=pages.join('\n');
    if(result.trim().length<40)throw new Error('This PDF appears scanned/image-only. Text extraction found almost nothing; OCR is not available yet.');
    return result;
  }
  function showWeatherDocument(info) {
    const out=$('datasetOutput');if(!out)return;
    const findings=info.findings.length?info.findings.map(x=>'<li>'+escapeHTML(x)+'</li>').join(''):'<li>No specific weather variables were confidently detected.</li>';
    const dates=info.dates.length?info.dates.map(escapeHTML).join(', '):'No clear date detected.';
    const units=info.units.length?info.units.map(escapeHTML).join(', '):'No recognised units found; do not assume them.';
    const body='<section class="context-card" style="margin:0 14px 14px"><div class="eyebrow">REPORT IDENTIFICATION</div><h3>What kind of report is this?</h3><p><strong>'+escapeHTML(info.kind)+'</strong></p><p>Identification is based on phrases in the document. It does not independently verify the publisher or whether the report is current.</p><h3>What does it tell us?</h3><ul>'+findings+'</ul><h3>Dates / period mentioned</h3><p>'+dates+'</p><h3>Units detected</h3><p>'+units+'</p><h3>Read the report text</h3><details><summary>Show extracted text ('+info.length.toLocaleString()+' characters)</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+escapeHTML(info.excerpt)+'</p></details><p><strong>Important:</strong> Check publisher, issue time, validity/expiry and affected places. This analysis does not create an official warning.</p><h3>AI explanation of this report</h3><div id="weatherAiExplanation" class="info-strip">FORECASTRA is preparing a plain-language explanation…</div><button class="secondary-btn" id="explainUploadedWeatherReport">Retry AI explanation</button></section>';
    out.innerHTML=panel('WEATHER REPORT INTERPRETER',escapeHTML(info.name),body);
    $('explainUploadedWeatherReport')?.addEventListener('click',runWeatherDocumentAI);runWeatherDocumentAI();
  }
  async function runWeatherDocumentAI() {
    const target=$('weatherAiExplanation');if(!target||!state.weatherDocument)return;
    target.textContent='Analysing the uploaded report with FORECASTRA Research AI…';
    try{
      const context=await aiContext(question);
      const question='Analyse the uploaded weather report and explain it to a general reader. Identify report type and issuing organisation only when explicitly stated. Explain purpose, key findings, important variables and units, dates and validity period, affected locations, what values mean and practical meaning. Distinguish measured observations, forecasts, numerical model output, satellite/radar products and official warnings. Point out uncertainty, missing context, possible expiry and anything that cannot be established. Do not invent details or treat the document as a current official warning without evidence.';
      const result=await getJSON('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question,context,history:[]})});
      target.textContent=result.answer||'The AI service returned no explanation.';
    }catch(error){target.textContent='Automatic AI explanation is unavailable: '+error.message+'. The extracted report and first-pass identification remain available above.';}
  }
  async function handleDatasetUpload(event) {
    const file=event.target.files?.[0];if(!file)return;
    try{
      if(file.size>25*1024*1024)throw new Error('File is larger than 25 MB.');
      if(!consumeFreeDailyLimit('datasetUploads',FREE_DAILY_LIMITS.datasetUploads,'dataset/report uploads')){event.target.value='';return;}
      if(/\.(pdf|txt)$/i.test(file.name)){
        const extracted=await readWeatherDocument(file);state.weatherDocument=identifyWeatherReport(extracted,file.name);state.dataset=null;
        showWeatherDocument(state.weatherDocument);statusToast('Report read. Identification and explanation are displayed below.');return;
      }
      let rows;
      if(/\.json$/i.test(file.name)){const json=JSON.parse(await file.text());rows=Array.isArray(json)?json:(json.data||json.rows||[json]);}
      else{if(!window.XLSX)throw new Error('Spreadsheet parser did not load.');const book=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true}),sheet=book.Sheets[book.SheetNames[0]];if(!sheet)throw new Error('No readable worksheet found.');rows=XLSX.utils.sheet_to_json(sheet,{defval:null,raw:true});}
      if(!Array.isArray(rows)||!rows.length||typeof rows[0]!=='object'||Array.isArray(rows[0]))throw new Error('No tabular rows were found.');
      if(rows.length>100000)throw new Error('More than 100,000 rows. Filter the file first.');
      const columns=[...new Set(rows.flatMap(row=>Object.keys(row||{})))];if(!columns.length)throw new Error('No columns found.');
      const normalized=rows.map(row=>Object.fromEntries(columns.map(column=>[column,row?.[column]??null]))),columnProfiles={},numeric=[];
      for(const column of columns){const present=normalized.map(row=>row[column]).filter(v=>v!==null&&v!==undefined&&String(v).trim()!==''),parsed=present.map(datasetNumber),count=parsed.filter(v=>v!==null).length,isNumeric=present.length>0&&count/present.length>=.85;if(isNumeric)numeric.push(column);columnProfiles[column]={type:isNumeric?'Numeric':'Text / mixed',present:present.length,missing:normalized.length-present.length,unique:new Set(present.map(datasetCellValue)).size,completeness:+(present.length/normalized.length*100).toFixed(1)};}
      const summary={};
      for(const column of numeric){const values=normalized.map(row=>datasetNumber(row[column])).filter(v=>v!==null).sort((a,b)=>a-b),mean=values.reduce((a,b)=>a+b,0)/values.length,variance=values.reduce((sum,v)=>sum+(v-mean)**2,0)/values.length,q1=datasetQuantile(values,.25),median=datasetQuantile(values,.5),q3=datasetQuantile(values,.75),iqr=q3-q1;summary[column]={count:values.length,mean:+mean.toFixed(3),median:+median.toFixed(3),min:values[0],max:values[values.length-1],stdDev:+Math.sqrt(variance).toFixed(3),q1:+q1.toFixed(3),q3:+q3.toFixed(3),outliersIQR:values.filter(v=>v<q1-1.5*iqr||v>q3+1.5*iqr).length};}
      const signatures=normalized.map(row=>JSON.stringify(columns.map(column=>datasetCellValue(row[column])))),duplicateRows=signatures.length-new Set(signatures).size;
      state.weatherDocument=null;state.dataset={name:file.name,rows:normalized,columns,numeric,summary,columnProfiles,duplicateRows,loadedAt:new Date().toISOString(),sizeBytes:file.size};
      renderDatasetOutput();statusToast('Loaded '+file.name+' · '+normalized.length.toLocaleString()+' rows · '+columns.length+' columns');
      saveSupabaseDatasetAnalysis(state.dataset).catch(error=>statusToast('Dataset summary was not saved: '+error.message,true));
    }catch(error){statusToast('File could not be analysed: '+error.message,true);}
    finally{event.target.value='';}
  }
  function classifyWeatherDataset(dataset) {
    const names=dataset.columns.map(column=>column.toLowerCase());
    const has=pattern=>names.some(name=>pattern.test(name));
    const groups={
      temperature:has(/temp|temperature|\btmax\b|\btmin\b|dew.?point/),
      rainfall:has(/rain|precip|\bprcp\b|snowfall|showers/),
      wind:has(/wind|gust/),
      humidity:has(/humid|\brh\b/),
      pressure:has(/pressure|\bmsl\b|barometric/),
      cloud:has(/cloud|overcast/),
      probability:has(/probab|chance|likelihood/),
      condition:has(/weather.?code|condition|description|phenomenon|weather/),
      visibility:has(/visibility/),
      location:has(/station|location|city|district|latitude|longitude|\blat\b|\blon\b/),
      time:has(/date|time|timestamp|valid|forecast|observed|issued/)
    };
    const weatherSignals=Object.values(groups).filter(Boolean).length;
    const weatherRelated=weatherSignals>=2 && (groups.temperature||groups.rainfall||groups.wind||groups.humidity||groups.pressure||groups.condition);
    if(!weatherRelated)return {isWeather:false,kind:'General dataset',summary:'The column names do not contain enough recognisable weather indicators to confidently identify this as a weather report.',groups};
    const name=dataset.name.toLowerCase();
    const forecast= /forecast|prediction|outlook|probability/.test(name)||groups.probability;
    const observed=/observed|observation|station|measured|actual/.test(name)||has(/observed|observation|station.?id|station.?name/);
    const historical=/histor|archive|past|recorded/.test(name);
    const kinds=[];
    if(forecast)kinds.push('weather forecast');
    if(observed)kinds.push('weather observation / station report');
    if(historical)kinds.push('historical weather record');
    if(groups.rainfall&&!groups.temperature&&!groups.wind)kinds.push('rainfall report');
    if(groups.wind&&!groups.rainfall&&!groups.temperature)kinds.push('wind report');
    const kind=kinds.length?kinds.join(' · '):'weather dataset (report type inferred from its columns)';
    const fields=[];
    if(groups.temperature)fields.push('temperature');
    if(groups.rainfall)fields.push('rainfall / precipitation');
    if(groups.wind)fields.push('wind speed or gusts');
    if(groups.humidity)fields.push('relative humidity');
    if(groups.pressure)fields.push('atmospheric pressure');
    if(groups.cloud)fields.push('cloud cover');
    if(groups.probability)fields.push('probability / chance');
    if(groups.condition)fields.push('weather conditions');
    if(groups.visibility)fields.push('visibility');
    const explanations=[];
    if(groups.temperature)explanations.push('Temperature columns show how warm or cool conditions are; check whether values are in °C or °F.');
    if(groups.rainfall)explanations.push('Rain or precipitation columns show the amount of water expected or measured over a stated period; confirm whether the unit is mm and whether it is hourly, daily or accumulated.');
    if(groups.wind)explanations.push('Wind columns describe air movement. Speed and gusts are different: gusts are short-lived stronger bursts. Check the stated unit (km/h, m/s or knots).');
    if(groups.humidity)explanations.push('Humidity describes how much water vapour is in the air relative to saturation; high humidity can make conditions feel more uncomfortable.');
    if(groups.pressure)explanations.push('Pressure helps describe atmospheric systems. A falling pressure trend can accompany developing low-pressure systems, but pressure alone does not establish a cyclone or severe-weather warning.');
    if(groups.cloud)explanations.push('Cloud-cover values describe how much of the sky is covered, often as a percentage.');
    if(groups.probability)explanations.push('A probability is a chance, not a certainty. For example, a 60% rain probability does not mean it will rain for 60% of the day.');
    if(groups.condition)explanations.push('Condition labels or weather codes categorise the reported sky or weather, such as clear, rain, fog or thunderstorm.');
    if(groups.visibility)explanations.push('Visibility indicates how far ahead objects can be clearly seen; low values may affect travel and outdoor activity.');
    const dateColumns=dataset.columns.filter(column=>/date|time|timestamp|valid|observed|issued/i.test(column));
    const locationColumns=dataset.columns.filter(column=>/station|location|city|district|latitude|longitude/i.test(column));
    return {isWeather:true,kind,fields,explanations,groups,dateColumns,locationColumns,summary:`This appears to be a ${kind}. It contains recognised fields for ${fields.join(', ')}. The report can describe conditions at a place and time, or provide an outlook, depending on its timestamps and source.`};
  }
  function weatherReportHtml(dataset) {
    const report=classifyWeatherDataset(dataset);
    if(!report.isWeather)return '';
    const fieldList=report.fields.map(escapeHTML).join(' · ');
    const notes=report.explanations.map(item=>'<li>'+escapeHTML(item)+'</li>').join('');
    const timeNote=report.dateColumns.length?'Time columns: '+report.dateColumns.map(escapeHTML).join(', ')+'.':'No clear date/time column was detected.';
    const placeNote=report.locationColumns.length?'Location columns: '+report.locationColumns.map(escapeHTML).join(', ')+'.':'No clear station or location column was detected.';
    return `<section class="context-card compact-report" style="margin:0 14px 14px">
      <div class="eyebrow">WEATHER REPORT</div><h3>${tr('Quick summary')}</h3>
      <p><strong>${escapeHTML(report.kind)}</strong> · ${fieldList}.</p>
      <details class="compact-details"><summary>${tr('View field meanings and limitations')}</summary>
        <p>${escapeHTML(report.summary)}</p><ul>${notes}</ul>
        <p>${timeNote} ${placeNote}</p>
        <p><strong>Important:</strong> This is a first-pass classification from column names. It does not verify the publisher or create an official warning. Check serious conditions with the relevant weather authority.</p>
      </details>
      <button class="secondary-btn" id="askWeatherReportAI" type="button">Ask Research AI for more detail</button>
    </section>`;
  }

  function datasetExplainColumn(column) {
    const d=state.dataset,p=d?.columnProfiles?.[column],v=d?.summary?.[column];if(!p)return '';
    const lines=[`“${column}” is classified as ${p.type.toLowerCase()}.`,`${p.present.toLocaleString()} of ${d.rows.length.toLocaleString()} records have a value (${p.completeness}% complete); ${p.missing.toLocaleString()} are blank.`,`${p.unique.toLocaleString()} distinct values were found.`];
    if(v){lines.push(`The average is ${v.mean}; the middle value (median) is ${v.median}. The observed range is ${v.min} to ${v.max}.`,v.stdDev===0?'All recorded values are identical.':`The standard deviation is ${v.stdDev}, which describes how spread out values are around the average.`,Math.abs(v.mean-v.median)<Math.max(v.stdDev*.1,.000001)?'The average and median are close.':v.mean>v.median?'The average is higher than the median; a few larger values may be pulling it upward.':'The average is lower than the median; a few smaller values may be pulling it downward.',`${v.outliersIQR} values are flagged as unusual by the IQR method. This does not mean they are errors.`);}
    return lines.map(line=>`<p>${escapeHTML(line)}</p>`).join('');
  }
  function buildDatasetAIQuestion(mode, customQuestion='') {
    const d=state.dataset;
    if(!d)return 'No dataset is currently loaded. Ask the user to upload a dataset first.';
    const stats=Object.entries(d.summary||{}).map(([field,value])=>({field,...value}));
    const profiles=Object.entries(d.columnProfiles||{}).slice(0,40).map(([field,value])=>({field,type:value.type,present:value.present,missing:value.missing,unique:value.unique,completeness:value.completeness}));
    const sample=d.rows.slice(0,3).map(row=>Object.fromEntries(d.columns.slice(0,8).map(column=>[column,String(row[column]??'').slice(0,120)])));
    const request=customQuestion.trim() || (mode==='brief'?'Give me a short, beginner-friendly explanation of this dataset and its most important findings.':mode==='deep'?'Give me a deeper, step-by-step explanation of this dataset, its statistics, possible meaning, data quality and limitations.':'Explain this dataset in simple language. Tell me what it contains, what the main numbers mean, what can and cannot be concluded, and what I should investigate next.');
    return ['You are FORECASTRA Research AI, explaining an uploaded dataset accurately to a learner.','The selected response language is '+languageName(currentLanguage())+'. Write every heading, sentence, field explanation, graph interpretation and recommendation only in this language. Preserve only proper names, standard scientific abbreviations, exact source identifiers, units and numeric values where translation would reduce accuracy; explain their meaning in the selected language. Never leave explanatory prose in English when Tamil or Hindi is selected.','Answer using only supplied dataset facts and clearly labelled general statistical knowledge.','Never guess the meaning or expansion of an acronym or field name. If its definition or unit is absent, say it is unknown and explain what metadata is needed.','Do not treat an index or score as flood probability, flood depth, severity, or a forecast unless the dataset documentation explicitly defines it that way.','Do not infer causation, geography, dates, independent events, official status, or model performance from row counts or summary statistics alone.','Explain mean, minimum, maximum, standard deviation, missing values and outlier flags in plain language. Distinguish computed facts from possible interpretations.','Descriptive statistics alone do not produce Model A/B scores; verified labels and a fair held-out test are required.','For ordinary questions, answer in 2–4 short sentences (about 50–90 words). For a dataset summary, give one short overview, up to three key findings, one data-quality caution and one useful next step. Expand only when the user explicitly asks for detail.','Use headings and concise bullet points only when they improve scanning.','USER REQUEST: '+request,'DATASET FACTS (computed in the browser): '+JSON.stringify({fileName:d.name,rowCount:d.rows.length,columnCount:d.columns.length,numericFields:d.numeric,duplicateRows:d.duplicateRows,columnProfiles:profiles,numericSummary:stats,sampleRows:sample})].join('\n\n');
  }
  async function askDatasetAI(mode='beginner') {
    const output=$('datasetAIResult');if(!state.dataset||!output)return;
    const question=$('datasetQuestion')?.value||'';
    if(mode==='custom'&&!question.trim()){statusToast('Enter a question about this dataset first.',true);return;}
    output.innerHTML='<div class="info-strip">FORECASTRA Research AI is analysing the dataset statistics and checking their limitations…</div>';
    const ids=['askDatasetSimple','askDatasetDeep','askDatasetBrief','askDatasetCustom'];ids.forEach(id=>{const button=$(id);if(button)button.disabled=true;});
    try{
      let context='';
      try{const compact=await aiContext();context=typeof compact==='string'?compact.slice(0,1800):JSON.stringify(compact).slice(0,1800);}catch(_contextError){context='FORECASTRA Data Laboratory dataset explanation; use only the compact dataset facts in the question.';}
      const datasetQuestion=buildDatasetAIQuestion(mode,question).slice(0,10000);
      const requestBody={question:datasetQuestion,context,history:[],language:currentLanguage()};
      const requestBytes=new TextEncoder().encode(JSON.stringify(requestBody)).length;
      if(requestBytes>14000)throw new Error('The compact dataset explanation is still too large ('+requestBytes+' bytes). Try a shorter custom question or a dataset with fewer columns.');
      const data=await getJSON('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(requestBody)});
      output.innerHTML='<section class="context-card" style="margin:12px 14px 14px"><div class="eyebrow">FORECASTRA RESEARCH AI · DATA EXPLANATION</div><div class="dataset-ai-answer">'+escapeHTML(data.answer).replace(/\n/g,'<br>')+'</div></section>';
    }catch(error){output.innerHTML='<div class="info-strip warning-strip">AI explanation unavailable: '+escapeHTML(error.message)+'. The chart and computed statistics remain available; check the Research AI connection and try again.</div>';}
    finally{ids.forEach(id=>{const button=$(id);if(button)button.disabled=false;});}
  }
  function datasetContextBrief(d) {
    const cols=d.columns.map(c=>String(c)), lower=cols.map(c=>c.toLowerCase()), file=String(d.name||'').toLowerCase();
    const has=re=>lower.some(c=>re.test(c)), nameHas=re=>re.test(file);
    const categories=[];
    if(has(/rain|precip|prcp|tmax|tmin|temperature|temp|humidity|humid|wind|pressure|weather|dew.?point|cloud|visibility/))categories.push('weather / climate');
    if(has(/dfsi|flood|inundat|flooded.?area|water.?level|river|discharge|streamflow/))categories.push('flood / hydrology');
    if(has(/cyclone|storm.?id|track.?point|ibtracs|basin|wind.?speed|central.?pressure/)&&has(/lat|latitude/)&&has(/lon|longitude/))categories.push('cyclone / storm track');
    if(has(/ndvi|evi|vegetation|modis|lst|land.?surface.?temp|thermal|brightness.?temperature/))categories.push('satellite / land surface');
    if(has(/drain|infrastructure|road|culvert|waterway|river.?network|geometry|shape|wkt|latitude|longitude|\blat\b|\blon\b/))categories.push('geospatial / infrastructure');
    if(nameHas(/dfsi|district.?flood.?severity/))categories.unshift('DFSI — District Flood Severity Index');
    if(!categories.length)categories.push('general environmental / tabular dataset');
    const isDFSI=has(/dfsi|district.?flood.?severity.?index|flood.?severity.?index/)||nameHas(/dfsi|district.?flood.?severity/);
    const isWeather=has(/rain|precip|prcp|temperature|tmax|tmin|humid|wind|pressure|dew.?point|weather|cloud|visibility/);
    const isFlood=has(/flood|inundat|flooded.?area|dfsi|water.?level|river|discharge|streamflow/);
    const isCyclone=categories.some(x=>/cyclone|storm track/.test(x));
    const isSatellite=categories.some(x=>/satellite/.test(x));
    const isGeo=categories.some(x=>/geospatial/.test(x));
    const fieldMeaning=c=>{
      const x=String(c).toLowerCase();
      const rules=[
        [/^(date|datetime|timestamp|time|valid_time|observation_time|issued_at|year|month|day)/,'Date/time of the record or observation. Check timezone, interval and whether it is observed, forecast, or issue time.'],
        [/(rain|precip|prcp|rainfall)/,'Precipitation amount or rate. Confirm units (often mm), accumulation interval (hourly/daily/total), and whether it is observed or forecast.'],
        [/(tmax|max.?temp|maximum.?temp)/,'Maximum temperature over the field’s stated interval. Confirm °C/°F and daily/hourly period.'],
        [/(tmin|min.?temp|minimum.?temp)/,'Minimum temperature over the field’s stated interval. Confirm °C/°F and daily/hourly period.'],
        [/(temperature|temp|tmean|mean.?temp|air.?temp)/,'Temperature measurement or average. Identify what is measured (air, soil, water, or land surface), height/depth, unit and time interval.'],
        [/(dew.?point)/,'Dew-point temperature: the temperature at which air would become saturated. It is commonly used with air temperature to understand moisture; check unit.'],
        [/(humidity|\brh\b|relative.?humid)/,'Relative humidity: how close the air is to saturation, usually percent (%). Confirm sensor level and observation time.'],
        [/(wind.?gust|gust)/,'Peak short-duration wind speed, which can be higher than sustained wind. Confirm unit and averaging interval.'],
        [/(wind.?speed|windspeed|\bwind\b)/,'Wind speed. Confirm unit (m/s, km/h, knots, etc.) and averaging period.'],
        [/(wind.?direction|direction_deg|\bwd\b)/,'Wind direction, usually degrees clockwise from north or a compass label. Check whether it means where wind comes from or goes toward.'],
        [/(pressure|barometric|mslp|sea.?level.?pressure)/,'Atmospheric pressure. Confirm whether station pressure or sea-level pressure, plus unit (hPa, mb, Pa) and timestamp.'],
        [/(cloud|overcast|sky.?cover)/,'Cloud or sky-cover amount, often expressed as a percentage or category. Check the scale and observation method.'],
        [/(visibility)/,'Visibility distance. Confirm unit and whether it is measured or coded.'],
        [/(weather.?code|condition|weather.?description)/,'Weather condition or code. Use the source’s code legend; numeric codes are categories, not quantities to average.'],
        [/(flood.?severity|\bdfsi\b|severity.?index|flood.?index)/,'Flood severity index/score. Treat as a defined composite historical indicator only if the source methodology confirms it; not automatically a live flood probability, depth or forecast.'],
        [/(total.?flood|flood.?count|total.?events|event.?count)/,'Number of flood events recorded for the stated place and period. Check event definition and coverage.'],
        [/(flood.?duration|mean.?duration|duration)/,'Duration of an event or average duration. Confirm unit (hours/days) and which events/period are included.'],
        [/(flooded.?area|inundated.?area|percent.?flooded|flood.?fraction)/,'Area or share identified as flooded. Confirm unit, denominator, mapping method and whether it is historical/event-specific.'],
        [/(water.?level|river.?level|stage|gauge)/,'Water level or river stage at a gauge/location. Check datum/reference height, unit, station ID and timestamp; level is not the same as discharge.'],
        [/(discharge|streamflow|flow_rate|flow)/,'Water flow rate (discharge). Confirm unit (e.g. m³/s), gauge/location and time interval.'],
        [/(cyclone|storm.?name|storm.?id|ibtracs)/,'Cyclone or storm identification/track record. Verify the agency/source, time convention and whether positions are best-track history or forecast track.'],
        [/(latitude|\blat\b)/,'Latitude coordinate. Check coordinate reference system and whether it represents a station, point, pixel or district centroid.'],
        [/(longitude|\blon\b|\blng\b)/,'Longitude coordinate. Check coordinate reference system and whether it represents a station, point, pixel or district centroid.'],
        [/(ndvi|evi|vegetation.?index)/,'Vegetation index derived from reflected light. It can indicate relative vegetation greenness/condition; check product, scale factor, cloud masking and date. It is not a direct measurement of plant health by itself.'],
        [/(lst|land.?surface.?temp|surface.?temperature|thermal)/,'Land-surface temperature or thermal observation. This is the temperature of the observed surface, not necessarily air temperature. Check Kelvin/Celsius scale, product and satellite overpass time.'],
        [/(population|human.?fatal|fatalit|death|injur|impact)/,'Historical population or impact measure. Confirm whether it is a count, estimate, rate or text field and the source period; do not treat it as a prediction.'],
        [/(district|state|region|city|location|station|place|name)/,'Geographic or station label used to locate/group records. Confirm spelling, administrative boundary version and identifier.'],
        [/(lgd|district.?code|state.?code|station.?id|site.?id|sensor.?id|record.?id|^id$|^code$)/,'Identifier/code for a location, station, sensor or record. It is a label; do not calculate averages from it.'],
        [/(elevation|altitude|height|dem|slope|aspect)/,'Terrain attribute. Confirm metres/feet, vertical datum, resolution and whether it is a point or raster-derived value.'],
        [/(area)/,'Area measure. Confirm unit, geographic boundary and whether it is a total area or percentage/fraction.'],
        [/(drain|culvert|road|infrastructure|river.?network|waterway|geometry|shape|wkt|geojson)/,'Infrastructure or spatial feature/geometry. Check geometry type, coordinate reference system, feature status and date of mapping.'],
        [/(source|provider|agency|dataset|product|version|method)/,'Metadata describing the data source, product, version or method. Use it to verify provenance and interpretation.'],
        [/(probability|chance|likelihood)/,'Probability/chance field if defined by the source. It is not certainty; verify what event, forecast horizon and calibration it refers to.'],
        [/(index|score|rank|class|category|severity)/,'Index, score, rank or category. Read the source methodology and scale before interpreting; numeric-looking categories may not be continuous measurements.']
      ];
      for(const [re,meaning] of rules)if(re.test(x))return meaning;
      return 'Column detected in the uploaded file. Its exact meaning is not safely identifiable from the name alone; check the original data dictionary, metadata and unit before interpreting it.';
    };
    const placeCols=cols.filter(c=>/district|state|region|city|station|location|latitude|longitude|\blat\b|\blon\b/i.test(c));
    const timeCols=cols.filter(c=>/date|time|timestamp|year|month|period|valid|observed|issued/i.test(c));
    const sourceCols=cols.filter(c=>/source|provider|agency|dataset|product|version/i.test(c));
    const sampleValues=c=>[...new Set(d.rows.map(row=>String(row[c]??'').trim()).filter(Boolean))].slice(0,4).join(', ');
    const coverage=[];
    for(const c of placeCols.slice(0,4))coverage.push(escapeHTML(c)+': '+escapeHTML(sampleValues(c)||'no sample values'));
    for(const c of timeCols.slice(0,3))coverage.push(escapeHTML(c)+': '+escapeHTML(sampleValues(c)||'no sample values'));
    const sourceNote=sourceCols.length
      ?'Source-related field(s) found: '+sourceCols.map(escapeHTML).join(', ')+'. Values may identify provenance, but should be checked against the original provider metadata.'
      :'The file itself does not clearly verify its publisher or source. FORECASTRA will not claim a source from the filename alone.';
    let overview='This uploaded table contains '+d.rows.length.toLocaleString()+' records and '+d.columns.length+' columns. Its field names suggest '+categories.join(', ')+'.';
    if(isWeather)overview+=' It appears to contain meteorological observations or weather-related values such as precipitation, temperature, wind, humidity or pressure. Each variable needs its unit, measurement height/depth and time interval.';
    if(isFlood)overview+=' It appears to contain flood/hydrology information, such as historical flood occurrence/impact, inundation extent, river stage or flow. Historical indicators and current measurements must be kept distinct.';
    if(isCyclone)overview+=' It appears to contain storm positions or track attributes. Check whether the records are historical best-track data or forecast positions.';
    if(isSatellite)overview+=' It appears to contain satellite-derived land/vegetation/thermal information. Product name, pixel resolution, scale factor, quality flags and observation date matter.';
    if(isGeo)overview+=' It appears to contain mapped locations or infrastructure/spatial features. Coordinate system, geometry and mapping date are important.';
    if(isDFSI)overview+=' DFSI is the District Flood Severity Index; interpret it using its documented methodology and scale, not as live flood probability, expected depth or a warning.';
    const fieldRows=cols.slice(0,40).map(c=>'<tr><td>'+escapeHTML(c)+'</td><td>'+escapeHTML(fieldMeaning(c))+'</td></tr>').join('');
    return '<section class="context-card" style="margin:0 14px 14px"><div class="eyebrow">DATA LABORATORY · DATASET EXPLAINER</div><h3>What is this data?</h3><p>'+escapeHTML(overview)+'</p><h3>What is it useful for?</h3><p>Depending on the verified source and definitions, these records can support understanding of past conditions, comparing places or periods, checking environmental patterns and research. A dataset by itself does not prove cause, provide a forecast, or issue an official alert.</p><h3>What area and period does it cover?</h3><p>'+(coverage.length?coverage.join(' · '):'No clear location or time fields were detected. Coverage cannot be established from the column names alone.')+'</p><h3>Where did it come from?</h3><p>'+sourceNote+'</p><h3>Field guide · what each column means</h3><p>Meanings below are plain-language matches to common field names. Where the name is ambiguous, the guide explicitly asks you to verify the source documentation.</p><div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>FIELD</th><th>EXPLANATION</th></tr></thead><tbody>'+fieldRows+'</tbody></table></div>'+(cols.length>40?'<p class="metric-foot">Showing first 40 fields; all columns remain available in the data profile and preview.</p>':'')+'<h3>Before using it for a risk conclusion</h3><ul><li>Verify source, version, date range, location coverage and units.</li><li>Check missing values, quality flags, duplicates and whether records are independent.</li><li>Separate historical observations, satellite snapshots, forecasts and official warnings.</li><li>Use current official alerts for safety decisions; this analysis is informational and not an emergency warning.</li></ul></section>';
  }

  function datasetCorrelationPairs(d){
    if(!d||!Array.isArray(d.numeric)||!Array.isArray(d.rows)||d.rows.length<10)return [];
    const candidates=d.numeric.filter(column=>!/(^id$|_id$|latitude|longitude|\blat\b|\blon\b|postcode|postal|zip|code$|index$)/i.test(String(column))).slice(0,14);
    const pairs=[];
    for(let a=0;a<candidates.length;a++){
      for(let b=a+1;b<candidates.length;b++){
        const x=[],y=[];
        for(const row of d.rows){
          const xv=datasetNumber(row[candidates[a]]),yv=datasetNumber(row[candidates[b]]);
          if(xv!==null&&yv!==null){x.push(xv);y.push(yv);}
        }
        if(x.length<10)continue;
        const meanX=x.reduce((sum,value)=>sum+value,0)/x.length;
        const meanY=y.reduce((sum,value)=>sum+value,0)/y.length;
        let numerator=0,denX=0,denY=0;
        for(let i=0;i<x.length;i++){
          const dx=x[i]-meanX,dy=y[i]-meanY;
          numerator+=dx*dy;denX+=dx*dx;denY+=dy*dy;
        }
        const denominator=Math.sqrt(denX*denY);
        if(!denominator)continue;
        const r=numerator/denominator;
        if(Number.isFinite(r))pairs.push({x:candidates[a],y:candidates[b],r,count:x.length});
      }
    }
    return pairs.sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)).slice(0,6);
  }
  function datasetCorrelationExplanation(pairs){
    if(!pairs.length){
      if(currentLanguage()==='ta')return 'ஒப்பிடக்கூடிய குறைந்தது 10 இணை எண் பதிவுகள் கொண்ட இரண்டு மாறிகள் கிடைக்கவில்லை. எனவே தவறான தொடர்பை காட்டாமல் இந்த விளக்கப்படம் காலியாக வைக்கப்பட்டுள்ளது.';
      if(currentLanguage()==='hi')return 'कम-से-कम 10 मिलान वाले संख्यात्मक रिकॉर्ड वाले दो चर उपलब्ध नहीं हैं। भ्रामक संबंध दिखाने के बजाय यह चार्ट खाली रखा गया है।';
      return 'There are not enough paired numeric records to calculate a reliable comparison. The chart is left empty rather than inventing a relationship.';
    }
    const top=pairs[0],direction=top.r>=0?'positive':'negative';
    if(currentLanguage()==='ta')return 'அதிகமான இணைந்த தொடர்பு: “'+top.x+'” மற்றும் “'+top.y+'” (r = '+top.r.toFixed(2)+', '+top.count+' இணைந்த பதிவுகள்). இது '+(top.r>=0?'இரண்டும் பொதுவாக ஒரே திசையில் மாறுகின்றன':'ஒன்று அதிகரிக்கும்போது மற்றொன்று குறையும் போக்கு உள்ளது')+' என்பதைக் குறிக்கிறது. தொடர்பு என்பது காரணத்திற்கான ஆதாரம் அல்ல; இடம், நேரம், அலகுகள் மற்றும் தரத் தரத்தைச் சரிபார்க்கவும்.';
    if(currentLanguage()==='hi')return 'सबसे मजबूत गणितीय संबंध: “'+top.x+'” और “'+top.y+'” (r = '+top.r.toFixed(2)+', '+top.count+' मिलान रिकॉर्ड). यह '+(top.r>=0?'दोनों के सामान्यतः एक ही दिशा में बदलने':'एक के बढ़ने पर दूसरे के घटने')+' का पैटर्न दिखाता है। सहसंबंध कारण का प्रमाण नहीं है; स्थान, समय, इकाइयों और गुणवत्ता की जाँच करें।';
    return 'Strongest measured relationship: “'+top.x+'” and “'+top.y+'” (r = '+top.r.toFixed(2)+' across '+top.count+' paired records). This is a '+direction+' correlation, meaning the values tend to move '+(top.r>=0?'in the same direction':'in opposite directions')+'. Correlation does not prove cause; check dates, locations, units and data quality before interpreting it.';
  }
  function plotDatasetCorrelations(){
    const d=state.dataset,canvas=$('datasetCorrelationChart');
    if(!canvas||!d)return;
    const pairs=datasetCorrelationPairs(d);
    const labels=pairs.map(pair=>pair.x+' ↔ '+pair.y);
    chart('datasetCorrelationChart','bar',labels,[{
      label:currentLanguage()==='ta'?'தொடர்பு அளவு':currentLanguage()==='hi'?'सहसंबंध':'Correlation',
      data:pairs.map(pair=>Number(pair.r.toFixed(3))),
      backgroundColor:pairs.map(pair=>pair.r>=0?'rgba(62,190,151,.68)':'rgba(229,161,90,.68)'),
      borderColor:pairs.map(pair=>pair.r>=0?'#3ebe97':'#e5a15a'),
      borderWidth:1,
      borderRadius:4
    }],{indexAxis:'y',scales:{x:{min:-1,max:1,title:{display:true,text:tr('Correlation (r)')}},y:{ticks:{autoSkip:false}}},plugins:{legend:{display:false}}});
    const note=$('datasetCorrelationExplanation');
    if(note)note.textContent=datasetCorrelationExplanation(pairs);
  }
  function datasetChartDescription(text){
    const language=currentLanguage();
    if(language==='ta')return text==='time'
      ? 'ஒவ்வொரு பட்டையும் அந்த நாளின் கிடைத்த அளவீடுகளின் சராசரியைக் காட்டுகிறது. இது காலப்போக்கில் ஏற்படும் மாற்றத்தை எளிதாக ஒப்பிட உதவும்.'
      : 'இந்த பட்டைகள் தரவு மதிப்புகள் எந்த வரம்புகளில் அடிக்கடி வருகின்றன என்பதைக் காட்டுகின்றன. அவை காலவரிசை அல்ல; பதிவுகளின் பகிர்வைக் காட்டுகின்றன.';
    if(language==='hi')return text==='time'
      ? 'हर बार उस दिन उपलब्ध मापों का औसत दिखाता है। इससे समय के साथ बदलाव की तुलना करना आसान होता है।'
      : 'ये बार दिखाते हैं कि डेटा मान किन सीमाओं में कितनी बार आते हैं। यह समय-श्रृंखला नहीं, बल्कि मानों का वितरण है।';
    return text==='time'
      ? 'Each bar shows the average of available records for that date or month. Grouping makes the overall pattern easier to compare than plotting thousands of raw rows.'
      : 'These bars show how often values fall within each range. This is a distribution, not a time trend.';
  }

  function renderDatasetOutput() {
    const d=state.dataset,output=$('datasetOutput');if(!d||!output)return;
    const options=d.numeric.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
    const missing=d.columns.reduce((sum,c)=>sum+d.columnProfiles[c].missing,0),total=d.rows.length*d.columns.length,complete=total?((total-missing)/total*100).toFixed(1):'0.0';
    const profileRows=d.columns.map(c=>{const p=d.columnProfiles[c];return `<tr><td>${escapeHTML(c)}</td><td>${p.type}</td><td>${p.present}</td><td>${p.missing}</td><td>${p.unique}</td><td>${p.completeness}%</td></tr>`;}).join('');
    const statsRows=d.numeric.map(c=>{const v=d.summary[c];return `<tr><td>${escapeHTML(c)}</td><td>${v.count}</td><td>${v.mean}</td><td>${v.median}</td><td>${v.min}</td><td>${v.max}</td><td>${v.stdDev}</td><td>${v.outliersIQR}</td></tr>`;}).join('');
    const preview=d.rows.slice(0,8).map(row=>`<tr>${d.columns.slice(0,8).map(c=>`<td>${escapeHTML(datasetCellValue(row[c]).slice(0,100))||'—'}</td>`).join('')}</tr>`).join('');
    const heads=d.columns.slice(0,8).map(c=>`<th>${escapeHTML(c)}</th>`).join('');
    const quality=[missing?`${missing.toLocaleString()} cells are blank across the table.`:'No blank cells were detected.',d.duplicateRows?`${d.duplicateRows} exact duplicate rows were found; check whether they represent repeated observations or accidental copies.`:'No exact duplicate rows were detected.'];
    const incomplete=d.columns.filter(c=>d.columnProfiles[c].completeness<90);if(incomplete.length)quality.push(`Columns below 90% completeness: ${incomplete.join(', ')}.`);
    output.innerHTML=`${panel('DATASET WORKSPACE',`${escapeHTML(d.name)} · ${d.rows.length.toLocaleString()} rows · ${d.columns.length} columns · ${(d.sizeBytes/1024).toFixed(1)} KB`,`
      <div class="stat-mini-grid"><div class="stat-mini"><span>ROWS</span><strong>${d.rows.length.toLocaleString()}</strong></div><div class="stat-mini"><span>COLUMNS</span><strong>${d.columns.length}</strong></div><div class="stat-mini"><span>NUMERIC FIELDS</span><strong>${d.numeric.length}</strong></div><div class="stat-mini"><span>COMPLETENESS</span><strong>${complete}%</strong></div></div>
      ${datasetContextBrief(d)}
      <section class="context-card" style="margin:0 14px 14px"><div class="eyebrow">DATA QUALITY SUMMARY</div><h3>How complete is this dataset?</h3><p>This file contains ${d.rows.length.toLocaleString()} records (rows) and ${d.columns.length} fields (columns). A row is one record; a column describes one attribute. ${d.numeric.length} fields were identified as numeric.</p><h3>Is the data complete?</h3><p>${complete}% of all cells contain values (${(total-missing).toLocaleString()} of ${total.toLocaleString()}).</p><ul>${quality.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><h3>How to understand the statistics</h3><p>Mean is the average; median is the middle value; minimum and maximum show the observed range; standard deviation describes spread; IQR outliers are values unusually far from the middle half of the data.</p></section>
            <section class="context-card" style="margin:0 14px 14px"><div class="eyebrow">ASK ABOUT YOUR DATA</div><h3>Want FORECASTRA to explain more?</h3><p>Choose a level of detail or ask your own question. The AI receives the dataset's computed statistics and a small sample of rows. Unknown units and field definitions must be identified instead of guessed.</p><div class="report-actions" style="display:flex;gap:8px;flex-wrap:wrap"><button class="secondary-btn" id="askDatasetSimple" type="button">Explain in simple words</button><button class="secondary-btn" id="askDatasetDeep" type="button">Explain more deeply</button><button class="secondary-btn" id="askDatasetBrief" type="button">Explain briefly</button></div><div class="field" style="padding:12px 0 0"><label for="datasetQuestion">ASK YOUR OWN QUESTION</label><input id="datasetQuestion" type="text" maxlength="500" placeholder="e.g. What does the DFSI mean, and what can this range tell us?"><button class="primary-btn" id="askDatasetCustom" type="button" style="margin-top:8px">Ask Research AI</button></div><div id="datasetAIResult" aria-live="polite"></div></section>
${weatherReportHtml(d)}
      <div class="report-actions" style="padding:0 14px 14px;display:flex;gap:8px;flex-wrap:wrap"><button class="secondary-btn" id="downloadDatasetCsv">Export dataset as CSV</button><button class="secondary-btn" id="downloadDatasetSummary">Export analysis JSON</button></div>
      <div class="field" style="padding:0 14px 12px"><label for="datasetColumn">CHOOSE A NUMERIC FIELD TO EXPLORE</label><select id="datasetColumn" ${d.numeric.length?'':'disabled'}>${options||'<option>No numeric fields detected</option>'}</select></div>
      <section class="context-card" id="datasetColumnExplanation" style="margin:0 14px 14px">${d.numeric.length?datasetExplainColumn(d.numeric[0]):'<p>No numeric columns were detected. Check whether numeric values contain text or unusual formatting.</p>'}</section>
      <div class="chart-box"><canvas id="datasetChart"></canvas></div>
      <section class="context-card" style="margin:10px 14px 14px"><div class="eyebrow">VARIABLE RELATIONSHIPS</div><h3>Which variables move together?</h3><p class="metric-foot">This compares numeric columns that share valid records. Values close to +1 tend to move together; values close to −1 tend to move in opposite directions; values near 0 show little linear relationship. Correlation does not prove that one variable causes another.</p><div class="chart-box data-relationship-chart"><canvas id="datasetCorrelationChart"></canvas></div><p id="datasetCorrelationExplanation" class="metric-foot" aria-live="polite">Checking the available pairs…</p></section>
      <h3 style="padding:12px 14px 4px">COLUMN QUALITY PROFILE</h3><p class="metric-foot" style="padding:0 14px">Valid = non-blank values · Unique = distinct values · Complete = percentage of rows with a value.</p>
      <div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>FIELD</th><th>TYPE</th><th>VALID</th><th>MISSING</th><th>UNIQUE</th><th>COMPLETE</th></tr></thead><tbody>${profileRows}</tbody></table></div>
      <h3 style="padding:12px 14px 4px">NUMERIC STATISTICS</h3><p class="metric-foot" style="padding:0 14px">Compare mean with median to understand the centre. A larger standard deviation means greater variation.</p>
      <div class="station-table-wrap"><table class="forecast-table"><thead><tr><th>FIELD</th><th>COUNT</th><th>MEAN</th><th>MEDIAN</th><th>MIN</th><th>MAX</th><th>STD DEV</th><th>IQR OUTLIERS</th></tr></thead><tbody>${statsRows||'<tr><td colspan="8" class="empty-cell">No numeric fields detected.</td></tr>'}</tbody></table></div>
      <details class="context-card" style="margin:12px 14px"><summary>Show original sample rows (first 8)</summary><h3 style="padding:12px 0 4px">DATA PREVIEW · FIRST 8 ROWS</h3><div class="station-table-wrap"><table class="forecast-table"><thead><tr>${heads}</tr></thead><tbody>${preview}</tbody></table></div><p class="metric-foot">These are original source rows for technical review. The main charts above use grouped summaries so broad patterns are easier to understand.</p></details>
      <p class="metric-foot" style="padding:10px 14px">These are descriptive statistics, not proof of cause or a forecast. For flood or weather analysis, verify units, timestamps, locations and independent observations before drawing conclusions. Data is analysed locally in this browser.</p>`)}`;
    $('datasetColumn')?.addEventListener('change',e=>{const box=$('datasetColumnExplanation');if(box)box.innerHTML=datasetExplainColumn(e.target.value);plotDatasetColumn(e.target.value);});
    $('downloadDatasetCsv')?.addEventListener('click',exportDatasetCsv);$('downloadDatasetSummary')?.addEventListener('click',exportDatasetSummary);
     $('askDatasetSimple')?.addEventListener('click',()=>askDatasetAI('beginner'));
     $('askDatasetDeep')?.addEventListener('click',()=>askDatasetAI('deep'));
     $('askDatasetBrief')?.addEventListener('click',()=>askDatasetAI('brief'));
     $('askDatasetCustom')?.addEventListener('click',()=>askDatasetAI('custom'));
     $('askWeatherReportAI')?.addEventListener('click',()=>askDatasetAI('deep'));
    if(d.numeric.length)plotDatasetColumn(d.numeric[0]);
    plotDatasetCorrelations();
  }
  function plotDatasetColumn(column) {
    const d=state.dataset;if(!d||!d.numeric.includes(column))return;
    const xColumn=d.columns.find(c=>/date|time|timestamp/i.test(c));
    const valid=d.rows.map(row=>({row,value:datasetNumber(row[column])})).filter(item=>item.value!==null);
    if(!valid.length){chart('datasetChart','bar',[],[]);return;}
    if(xColumn){
      const dated=valid.map(item=>{
        const raw=String(item.row[xColumn]??'').trim();
        let bucket='';
        if(/^\d{4}$/.test(raw))bucket=raw;
        else if(/^\d{4}[-/]\d{1,2}/.test(raw)){
          const match=/^(\d{4})[-/](\d{1,2})/.exec(raw);
          if(match)bucket=match[1]+'-'+String(match[2]).padStart(2,'0');
        }else{
          const time=Date.parse(raw);
          if(Number.isFinite(time))bucket=new Date(time).toISOString().slice(0,7);
        }
        return bucket?{bucket,value:item.value}:null;
      }).filter(Boolean);
      if(dated.length>=10){
        const groups=new Map();
        dated.forEach(item=>{if(!groups.has(item.bucket))groups.set(item.bucket,[]);groups.get(item.bucket).push(item.value);});
        const entries=[...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
        const divisor=Math.max(1,Math.ceil(entries.length/90));
        const reduced=[];
        for(let i=0;i<entries.length;i+=divisor){
          const chunk=entries.slice(i,i+divisor);
          const nums=chunk.flatMap(([,values])=>values);
          reduced.push({label:chunk.length===1?chunk[0][0]:chunk[0][0]+' – '+chunk[chunk.length-1][0],mean:nums.reduce((a,b)=>a+b,0)/nums.length,count:nums.length});
        }
        const note=$('datasetColumnExplanation');
        if(note)note.insertAdjacentHTML('beforeend','<p class="metric-foot">'+escapeHTML(datasetChartDescription('time'))+' '+reduced.reduce((sum,item)=>sum+item.count,0).toLocaleString(languageLocale())+' valid records grouped into '+reduced.length+' time bins. Missing values are excluded.</p>');
        chart('datasetChart','bar',reduced.map(item=>item.label),[{
          label:column+' · '+(currentLanguage()==='ta'?'கால இடைவெளி சராசரி':currentLanguage()==='hi'?'समय समूह औसत':'grouped average'),
          data:reduced.map(item=>item.mean),
          backgroundColor:'rgba(53,200,229,.62)',borderColor:'#35c8e5',borderWidth:1,borderRadius:4
        }],{scales:{y:{title:{display:true,text:column}},x:{ticks:{maxTicksLimit:10}}}});
        return;
      }
    }
    const values=valid.map(item=>item.value);
    const min=Math.min(...values),max=Math.max(...values),binCount=max===min?1:10;
    const width=max===min?1:(max-min)/binCount;
    const bins=Array.from({length:binCount},(_,index)=>({low:min+index*width,high:index===binCount-1?max:min+(index+1)*width,count:0}));
    values.forEach(value=>{
      const index=max===min?0:Math.min(binCount-1,Math.floor((value-min)/width));
      bins[index].count++;
    });
    const labels=bins.map((bin,index)=>max===min?String(bin.low.toFixed(2)):bin.low.toFixed(2)+'–'+bin.high.toFixed(2));
    const note=$('datasetColumnExplanation');
    if(note)note.insertAdjacentHTML('beforeend','<p class="metric-foot">'+escapeHTML(datasetChartDescription('distribution'))+' '+values.length.toLocaleString(languageLocale())+' valid values were used; missing values were excluded.</p>');
    chart('datasetChart','bar',labels,[{
      label:currentLanguage()==='ta'?'பதிவுகளின் எண்ணிக்கை':currentLanguage()==='hi'?'रिकॉर्ड की संख्या':'Number of records',
      data:bins.map(bin=>bin.count),
      backgroundColor:'rgba(112,214,177,.64)',borderColor:'#70d6b1',borderWidth:1,borderRadius:4
    }],{scales:{y:{beginAtZero:true,title:{display:true,text:currentLanguage()==='ta'?'பதிவுகள்':currentLanguage()==='hi'?'रिकॉर्ड':'Records'}},x:{ticks:{maxTicksLimit:10}}}});
  }
  function exportDatasetCsv() {
    const d=state.dataset;if(!d)return;
    const quote=value=>{const text=datasetCellValue(value);return /[",\n\r]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;};
    const csv=[d.columns.map(quote).join(','),...d.rows.map(row=>d.columns.map(column=>quote(row[column])).join(','))].join('\n');
    createDownload(`${d.name.replace(/\.[^.]+$/,'')}-cleaned.csv`,csv,'text/csv;charset=utf-8');
  }
  function exportDatasetSummary() {
    const d=state.dataset;if(!d)return;
    const payload={fileName:d.name,loadedAt:d.loadedAt,rowCount:d.rows.length,columnCount:d.columns.length,duplicateRows:d.duplicateRows,columnProfiles:d.columnProfiles,numericSummary:d.summary,notes:['Numeric blanks are excluded, not converted to zero.','Outliers use the 1.5 × IQR rule.','Outlier flags require domain review.']};
    createDownload(`${d.name.replace(/\.[^.]+$/,'')}-analysis.json`,JSON.stringify(payload,null,2),'application/json');
  }
  function createDownload(filename,content,type) {
    const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function reportPayload() {
    return {
      platform:'FORECASTRA · Quantum Minds',
      version:'2.1.0-research-workspaces',
      generatedAt:new Date().toISOString(),
      location:state.location,
      weather:state.weather?{provider:'Open-Meteo',retrievedAt:state.weatherFetchedAt,validAt:state.weather.current?.time,timezone:state.weather.timezone,current:state.weather.current,daily:state.weather.daily}:null,
      secondaryWeatherSources:state.weatherSources||null,
      ensembleModels:(state.ensembleData||[]).map(model=>({id:model.id,name:model.name,members:model.members})),
      liveStationReport:state.liveMetar||null,
      eventIntelligence:state.eventIntelData?{checkedAt:state.eventIntelData.fetchedAt,sourceStatus:state.eventIntelData.sources,recordCount:(state.eventIntelData.records||[]).length,records:(state.eventIntelData.records||[]).slice(0,100)}:null,
      floodEvidence:state.floodIntelData?{inventoryCount:state.floodIntelData.inventoryCount,geocodedCount:state.floodIntelData.geocodedCount,ungeocodedCount:state.floodIntelData.ungeocodedCount,districtAreaRows:(state.floodIntelData.districtArea||[]).length,districtImpactRows:(state.floodIntelData.districtImpact||[]).length}:null,
      riverEvidence:state.riverIntelData?{returnedRows:(state.riverIntelData.records||[]).length,note:state.riverIntelData.note}:null,
      infrastructureEvidence:state.infrastructureIntelData?{waterwayVertices:(state.infrastructureIntelData.waterways||[]).length,waterBodyVertices:(state.infrastructureIntelData.waterBodies||[]).length,osmFeatures:(state.infrastructureIntelData.osmFeatures||[]).length,osmStatus:state.infrastructureIntelData.osmStatus,drainageInventory:state.infrastructureIntelData.drainageRecords,note:state.infrastructureIntelData.note}:null,
      landslideTerrain:state.landslideTerrain||null,
      whatIfScenario:state.whatIfScenario||null,
      scientificEvidence:state.reportEvidence||state.intelHubData||null,
      elevationM:state.elevation,
      screeningIndicators:state.alertMetrics,
      methodsAndCaveats:[
        'Forecast-grid data are not fixed-station observations.',
        'Secondary provider conditions are cross-provider estimates, not certified ground truth.',
        'Forecast verification metrics require accepted time-matched independent observations.',
        'Historical flood inventory rows are not live flood boundaries or current inundation.',
        'OSM road/bridge tags are map context, not engineering condition inspections.',
        'The local terrain gradient is not a validated landslide susceptibility raster.',
        'The Rational Method what-if output uses user-supplied assumptions and is not a calibrated catchment model.',
        'Official public warnings must be checked directly with the relevant issuing authority.'
      ],
      uploadedDataset:state.dataset?{name:state.dataset.name,rows:state.dataset.rows.length,summary:state.dataset.summary}:null
    };
  }
  function exportJSONReport(){createDownload(`forecastra-report-${isoDate(new Date())}.json`,JSON.stringify(reportPayload(),null,2),'application/json');}
  function exportForecastCSV(){const d=state.weather?.daily;if(!d){statusToast('Weather data is not available.',true);return;}const lines=['date,temp_min_c,temp_max_c,precipitation_mm,precipitation_probability_max_pct,wind_speed_max_kmh'];d.time.forEach((date,i)=>lines.push([date,d.temperature_2m_min[i],d.temperature_2m_max[i],d.precipitation_sum[i],d.precipitation_probability_max[i],d.wind_speed_10m_max[i]].join(',')));createDownload(`forecastra-forecast-${isoDate(new Date())}.csv`,lines.join('\n'),'text/csv');}
  async function refreshHealthStatus(){
    const el=$('healthResult');if(!el)return;
    if(!state.supabase){el.textContent='Supabase is not configured. Check the public project URL and publishable key in docs/config.js.';return;}
    el.textContent='Testing read-only access to the official-alert table…';
    try{
      const {error}=await state.supabase.from('official_alerts').select('id',{head:true,count:'exact'}).limit(1);
      if(error)throw error;
      el.textContent='Supabase public Data API read succeeded. This verifies table access only; it does not test Groq/OpenRouter or every Edge Function.';
    }catch(error){
      el.textContent='Supabase read test failed: '+(error?.message||String(error))+' · Configured keys alone do not prove database connectivity.';
    }
  }
  async function testGroqModels(){
    const el=$('healthResult');if(!el)return;
    el.textContent='AI provider health is tested when Research AI sends a request through forecastra-ai. This panel does not claim Groq or OpenRouter is healthy before a successful response. Provider credentials remain server-side.';
  }
  function saveSettings(){state.settings.autoSpeak=$('autoSpeakSetting')?.checked??true;state.settings.voice=$('voiceSetting')?.checked??true;localStorage.setItem('forecastraSettings',JSON.stringify(state.settings));localStorage.setItem('forecastraTheme',document.body.classList.contains('light')?'light':'dark');statusToast('Preferences saved on this device.');}
  function formatAssistantText(source){
    const safe=escapeHTML(String(source??'')).replace(/\r/g,'');
    const inline=value=>value.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*])\*([^*]+)\*(?!\*)/g,'$1<em>$2</em>');
    const lines=safe.split('\n'),blocks=[];let paragraph=[],list=[],listType='';
    const flushParagraph=()=>{if(paragraph.length){blocks.push('<p>'+paragraph.map(inline).join(' ')+'</p>');paragraph=[];}};
    const flushList=()=>{if(list.length){blocks.push('<'+listType+'>'+list.map(item=>'<li>'+inline(item)+'</li>').join('')+'</'+listType+'>');list=[];listType='';}};
    for(const line of lines){const t=line.trim();if(!t){flushParagraph();flushList();continue;}const heading=t.match(/^#{1,3}\s+(.+)$/);const bullet=t.match(/^[-*•]\s+(.+)$/);const numbered=t.match(/^\d+[.)]\s+(.+)$/);
      if(heading){flushParagraph();flushList();blocks.push('<h4>'+inline(heading[1])+'</h4>');continue;}
      if(bullet||numbered){flushParagraph();const type=bullet?'ul':'ol';if(listType&&listType!==type)flushList();listType=type;list.push((bullet||numbered)[1]);continue;}
      flushList();paragraph.push(t);
    }flushParagraph();flushList();return blocks.join('')||'<p></p>';
  }
  function attachInlineResearchChart(bubble,spec){
    if(!bubble||!spec)return;
    const wrap=document.createElement('section');wrap.className='chat-inline-chart';
    const heading=document.createElement('div');heading.className='chat-inline-chart-heading';heading.textContent=spec.title||'Research graph';
    const canvas=document.createElement('canvas');canvas.id='inline-research-chart-'+Date.now()+'-'+Math.floor(Math.random()*100000);
    const frame=document.createElement('div');frame.className='chat-inline-chart-frame';frame.append(canvas);
    const source=document.createElement('p');source.className='chat-inline-chart-source';source.textContent=spec.source||'Source and date range are shown in the chart data.';
    wrap.append(heading,frame,source);bubble.append(wrap);
    chart(canvas.id,spec.type||'line',spec.labels||[],spec.datasets||[],spec.options||{});
  }
  function addChatMessage(role,text,chartSpec){
    const stream=$('chatStream');if(!stream)return;stream.querySelector('.chat-welcome')?.remove();
    const row=document.createElement('div');row.className='chat-message '+role;
    const avatar=document.createElement('div');avatar.className='chat-avatar';
    if(role==='user')avatar.textContent='YOU';
    else{const logo=document.createElement('img');logo.src='./icon.png';logo.alt='FORECASTRA';logo.className='chat-avatar-logo';avatar.append(logo);}
    const bubble=document.createElement('div');bubble.className='chat-bubble';
    if(role==='assistant')bubble.innerHTML=formatAssistantText(text);else bubble.textContent=text;
    row.append(avatar,bubble);stream.append(row);
    if(role==='assistant'&&chartSpec)attachInlineResearchChart(bubble,chartSpec);
    stream.scrollTop=stream.scrollHeight;return bubble;
  }
  function renderChatHistory(){
    const list=$('researchHistoryItems');
    const count=$('researchHistoryCount');
    const items=(state.chat||[]).slice(-100);
    if(count)count.textContent=String(items.length);
    if(!list)return;
    list.innerHTML='';
    if(!items.length){
      const empty=document.createElement('div');
      empty.className='research-history-empty';
      empty.textContent='No saved messages yet. Your Research AI conversations will appear here after you start chatting.';
      list.append(empty);
      return;
    }
    let lastDay='';
    items.forEach((item,index)=>{
      const rawDate=item.createdAt||item.created_at||null;
      let dayLabel='Earlier saved messages';
      if(rawDate){
        const date=new Date(rawDate);
        if(Number.isFinite(date.getTime()))dayLabel=new Intl.DateTimeFormat(languageLocale(),{dateStyle:'full'}).format(date);
      }
      if(dayLabel!==lastDay){
        const divider=document.createElement('div');
        divider.className='research-history-day';
        divider.textContent=dayLabel;
        list.append(divider);
        lastDay=dayLabel;
      }
      const entry=document.createElement('article');
      entry.className='research-history-entry '+(item.role==='user'?'history-user':'history-assistant');
      const meta=document.createElement('div');
      meta.className='research-history-meta';
      const role=document.createElement('strong');
      role.textContent=item.role==='user'?'YOU':'FORECASTRA';
      const time=document.createElement('span');
      if(rawDate){
        const date=new Date(rawDate);
        time.textContent=Number.isFinite(date.getTime())?new Intl.DateTimeFormat(languageLocale(),{hour:'2-digit',minute:'2-digit'}).format(date):'';
      }else time.textContent='';
      meta.append(role,time);
      const message=document.createElement('div');
      message.className='research-history-message';
      if(item.role==='assistant')message.innerHTML=formatAssistantText(item.content||'');
      else message.textContent=String(item.content||'');
      entry.append(meta,message);
      if(item.chartSpec){
        const graph=document.createElement('div');
        graph.className='research-history-graph-note';
        graph.textContent='Graph included in this response: '+(item.chartSpec.title||'Research chart');
        entry.append(graph);
      }
      list.append(entry);
    });
    list.scrollTop=list.scrollHeight;
  }
  async function loadResearchStationObservations(force=false){
    const locationKey=`${Number(state.location?.lat).toFixed(4)},${Number(state.location?.lon).toFixed(4)}`;
    if(!force&&Array.isArray(state.researchStationRows)&&state.researchStationLocationKey===locationKey) return state.researchStationRows;
    state.researchStationRows=null;
    state.researchNearestStation=null;
    state.researchStationLocationKey=locationKey;
    if(!state.supabase) return [];
    const {data,error}=await state.supabase.from('river_water_levels_raw')
      .select('station,agency,state,district,river,latitude,longitude,observed_at_local,water_level_m,quality_review_flags,source_file')
      .eq('state','Tamil Nadu').not('water_level_m','is',null)
      .order('observed_at_local',{ascending:false}).limit(3000);
    if(error) throw error;
    const rows=data||[],lat=Number(state.location?.lat),lon=Number(state.location?.lon);
    const rad=x=>x*Math.PI/180;
    const distance=row=>{const dLat=rad(Number(row.latitude)-lat),dLon=rad(Number(row.longitude)-lon);const h=Math.sin(dLat/2)**2+Math.cos(rad(lat))*Math.cos(rad(Number(row.latitude)))*Math.sin(dLon/2)**2;return 6371*2*Math.asin(Math.sqrt(h));};
    const groups=new Map();
    for(const row of rows){const key=row.station||'Unknown station';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
    const nearest=[...groups.entries()].map(([name,items])=>({name,items,distance:items[0].latitude!=null&&items[0].longitude!=null&&Number.isFinite(lat)&&Number.isFinite(lon)?distance(items[0]):Infinity})).sort((a,b)=>a.distance-b.distance)[0];
    state.researchNearestStation=nearest?{name:nearest.name,district:nearest.items[0].district,distanceKm:nearest.distance}:null;
    const unique=new Map();
    for(const row of (nearest?.items||[])){const key=row.observed_at_local;if(!unique.has(key))unique.set(key,row);}
    state.researchStationRows=[...unique.values()].slice(0,72).reverse();
    return state.researchStationRows;
  }
  async function loadResearchStationGraph(){
    const status=$('researchStationStatus');
    if(status)status.textContent='Loading stored Tamil Nadu station observations…';
    try{
      const rows=await loadResearchStationObservations(),nearest=state.researchNearestStation;
      if(!rows.length||!nearest||nearest.distanceKm>150){if(status)status.textContent='No suitably nearby Tamil Nadu river station was found for this selected location. No station graph is shown.';return;}
      if(status)status.textContent=nearest.name+' · '+(nearest.district||'Tamil Nadu')+' · '+nearest.distanceKm.toFixed(1)+' km from selected location · '+rows.length+' stored observations · most recent: '+(rows[rows.length-1]?.observed_at_local||'');
      chart('researchStationChart','line',rows.map(r=>r.observed_at_local||''),[{label:'Observed river water level (m)',data:rows.map(r=>Number(r.water_level_m)),borderColor:'#70d6b1',backgroundColor:'rgba(112,214,177,.10)',fill:true,tension:.18,pointRadius:1}]);
    }catch(error){if(status)status.textContent='Station observations could not be loaded: '+error.message;}
  }

  async function cachedResearchEvidence(key, ttlMs, loader) {
    const cache = state.researchModuleCache || (state.researchModuleCache = {});
    const existing = cache[key];
    if (existing && Date.now() - existing.cachedAt < ttlMs) {
      return { ...existing.payload, cacheState: 'cached', checkedAt: existing.checkedAt };
    }
    try {
      const payload = await loader();
      const checkedAt = new Date().toISOString();
      cache[key] = { cachedAt: Date.now(), checkedAt, payload };
      return { ...payload, cacheState: 'refreshed', checkedAt };
    } catch (error) {
      const message = String(error?.message || error).slice(0, 220);
      if (existing) return { ...existing.payload, cacheState: 'stale_cache', refreshError: message, checkedAt: existing.checkedAt };
      return { status: 'unavailable', error: message, cacheState: 'failed', checkedAt: new Date().toISOString() };
    }
  }

  async function collectInterconnectedResearchEvidence(question = '') {
    const q = String(question || '').toLowerCase();
    const needsFlood = /\b(flood|inundation|waterlogging|water.logged)\b/.test(q);
    const needsRiver = /\b(river|water.?level|streamflow|discharge|gauge|flood)\b/.test(q);
    const needsInfrastructure = /\b(drainage|infrastructure|road|bridge|culvert|blockage|landslide|flood)\b/.test(q);
    const needsCyclone = /\b(cyclone|tropical storm|storm track)\b/.test(q);
    const needsGlobalHazards = /\b(earthquake|wildfire|multi.?hazard|disaster event)\b/.test(q);
    const needsOcean = /\b(ocean|tsunami|wave|sea level|swell|marine)\b/.test(q);
    const needsAirQuality = /\b(air quality|aqi|pm2.?5|pm10|pollution)\b/.test(q);
    const needsTraffic = /\b(traffic|road closure|road disruption|response route)\b/.test(q);
    const needsVisualCrossing = /\b(visual crossing|historical weather|weather history|past 30 days|last 30 days)\b/.test(q);
    const needsRegistry = /\b(source|dataset|data catalog|coverage|validation|accuracy|reliability|all modules|interconnect|project status|system status|climate archive|historical data)\b/.test(q);
    const evidence = {};
    const tasks = [];
    const schedule = (key, ttl, loader) => {
      tasks.push(cachedResearchEvidence(key, ttl, loader).then(value => { evidence[key] = value; }));
    };

    if (state.supabase?.functions?.invoke) {
      if (needsRegistry) {
        schedule('sourceAndValidationRegistry', 10 * 60 * 1000, async () => {
          const data = await callIntelligenceHub('status');
          state.intelHubData = data;
          state.intelHubFetchedAt = data.checkedAt || new Date().toISOString();
          const datasets = Array.isArray(data.datasets) ? data.datasets : [];
          return {
            status: 'retrieved', summary: data.summary || {}, dataQuality: data.dataQuality || {},
            checkedAt: data.checkedAt || null, registeredDatasetCount: datasets.length,
            sources: datasets.slice(0, 18).map(row => ({
              key: row.dataset_key, provider: row.provider, title: row.title,
              integrationStatus: row.integration_status || row.status,
              lastVerifiedAt: row.last_verified_at || null, lastIngestedAt: row.last_ingested_at || null
            }))
          };
        });
      }
      if (needsFlood) {
        schedule('historicalFloodInventory', 10 * 60 * 1000, async () => {
          const data = await callIntelligenceHub('flood');
          state.floodIntelData = data;
          const events = Array.isArray(data.events) ? data.events : [];
          const unlocated = Array.isArray(data.ungeocodedEvents) ? data.ungeocodedEvents : [];
          const area = Array.isArray(data.districtArea) ? data.districtArea : [];
          return {
            status: 'retrieved', checkedAt: data.checkedAt || null,
            inventoryCount: data.inventoryCount ?? events.length + unlocated.length,
            geocodedCount: data.geocodedCount ?? events.length,
            ungeocodedCount: data.ungeocodedCount ?? unlocated.length,
            eventExamples: events.slice(0, 6).map(row => ({
              location: row.location || row.districts || null, state: row.state || null,
              startDate: row.start_date || null, cause: row.main_cause || null,
              source: row.event_source || null, latitude: row.latitude ?? null, longitude: row.longitude ?? null
            })),
            districtAreaExamples: area.slice(0, 5).map(row => ({
              district: row.Dist_Name || null,
              floodedAreaPercent: row.Corrected_Percent_Flooded_Area ?? row.Percent_Flooded_Area ?? null,
              source: row.import_source || null
            })),
            limitation: data.note || 'Historical inventory records are not a validated flood-model test set.'
          };
        });
      }
      if (needsRiver) {
        schedule('nearbyRiverEvidence', 5 * 60 * 1000, async () => {
          const data = await callIntelligenceHub('river', { lat: state.location.lat, lon: state.location.lon });
          state.riverIntelData = data;
          const rows = Array.isArray(data.records) ? data.records : [];
          return {
            status: 'retrieved', checkedAt: data.checkedAt || null, note: data.note || null,
            recordCount: rows.length,
            records: rows.slice(0, 10).map(row => ({
              station: row.station || null, river: row.river || null, district: row.district || null,
              observedAt: row.observed_at_local || null, waterLevelM: row.water_level_m ?? null,
              qualityFlags: row.quality_review_flags || null, discharge: row.discharge ?? null
            })),
            limitation: 'These are source water-level records. Do not infer discharge, flow or flood-danger thresholds unless supplied and quality-accepted.'
          };
        });
      }
      if (needsInfrastructure) {
        schedule('nearbyInfrastructureEvidence', 10 * 60 * 1000, async () => {
          const data = await callIntelligenceHub('infrastructure', { lat: state.location.lat, lon: state.location.lon });
          state.infrastructureIntelData = data;
          const waterways = Array.isArray(data.waterways) ? data.waterways : [];
          const waterBodies = Array.isArray(data.waterBodies) ? data.waterBodies : [];
          const osmFeatures = Array.isArray(data.osmFeatures) ? data.osmFeatures : [];
          return {
            status: 'retrieved', checkedAt: data.checkedAt || null,
            waterwaysCount: waterways.length, waterBodiesCount: waterBodies.length,
            mappedInfrastructureFeatures: osmFeatures.length,
            examples: osmFeatures.slice(0, 8).map(item => ({
              name: item.name || item.properties?.name || null,
              type: item.highway || item.properties?.highway || item.bridge || item.properties?.bridge || null
            })),
            limitation: 'Mapped features do not establish drainage capacity, blockage, condition, flow or hydraulic performance.'
          };
        });
      }
      if (needsCyclone) {
        schedule('cycloneSources', 5 * 60 * 1000, async () => {
          const { data, error } = await state.supabase.functions.invoke('forecastra-cyclone-intel', {
            body: { mode: 'current', from: dateAgo(30), to: isoDate() }
          });
          if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Cyclone source request failed.'));
          if (data?.error) throw new Error(data.error);
          const records = Array.isArray(data?.records) ? data.records : [];
          return {
            status: 'retrieved', fetchedAt: data.fetchedAt || null,
            sources: (data.sources || []).map(source => ({ name: source.name, ok: source.ok, status: source.status, error: source.error || null })),
            recordCount: records.length,
            records: records.slice(0, 8).map(row => ({
              title: row.title, source: row.source, kind: row.kind, severity: row.severity,
              area: row.area, issuedAt: row.issuedAt, expiresAt: row.expiresAt, status: row.status
            })),
            limitation: 'Historical tracks, global events and official warnings are different evidence types.'
          };
        });
      }
      if (needsGlobalHazards) {
        schedule('globalHazardEvents', 5 * 60 * 1000, async () => {
          const { data, error } = await state.supabase.functions.invoke('forecastra-multihazard', {
            body: { mode: 'history', from: dateAgo(14), to: isoDate() }
          });
          if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Multi-hazard source request failed.'));
          if (data?.error) throw new Error(data.error);
          const records = Array.isArray(data?.records) ? data.records : [];
          return {
            status: 'retrieved', fetchedAt: data.fetchedAt || null, summary: data.summary || {},
            sources: (data.sources || []).map(source => ({ name: source.name, ok: source.ok, status: source.status, error: source.error || null })),
            records: records.slice(0, 8).map(row => ({
              title: row.title, source: row.source, hazard: row.hazard, severity: row.severity,
              area: row.area, issuedAt: row.issuedAt, status: row.status
            })),
            limitation: 'Global event-detection records are not official local warnings or forecasts.'
          };
        });
      }
      if (needsOcean) {
        schedule('oceanAndTsunamiSources', 10 * 60 * 1000, async () => {
          const { data, error } = await state.supabase.functions.invoke('forecastra-ocean-intel', {
            body: { latitude: state.location.lat, longitude: state.location.lon }
          });
          if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Ocean source request failed.'));
          if (data?.error) throw new Error(data.error);
          state.oceanOfficial = data;
          state.tsunamiCheck = data.tsunami || { status: 'unverified' };
          return {
            status: data.tsunami?.status || 'official status unverified',
            checkedAt: data.checkedAt || null, tsunami: data.tsunami || null,
            sources: data.sources || [],
            limitation: 'An unavailable or unverified official bulletin is not an all-clear. Check INCOIS directly.'
          };
        });
      }
      if (needsVisualCrossing) {
        schedule('visualCrossingHistory', 30 * 60 * 1000, async () => {
          const { data, error } = await state.supabase.functions.invoke('forecastra-visual-crossing', {
            body: { lat: state.location.lat, lon: state.location.lon, start: 'last30days' }
          });
          if (error) throw new Error(await edgeFunctionErrorMessage(error, 'Visual Crossing history request failed.'));
          if (data?.error) throw new Error(data.error);
          const days = Array.isArray(data?.days) ? data.days : [];
          return {
            status: days.length ? 'retrieved' : 'no daily records returned',
            source: data.source || 'Visual Crossing', resolvedAddress: data.resolvedAddress || null,
            timezone: data.timezone || null, dayCount: days.length,
            recentDailyRecords: days.slice(-12).map(day => ({
              date: day.datetime, temperatureC: day.temp, minTemperatureC: day.tempmin,
              maxTemperatureC: day.tempmax, precipitationMm: day.precip,
              precipitationProbabilityPercent: day.precipprob, windSpeedKph: day.windspeed,
              conditions: day.conditions
            })),
            limitation: 'This optional provider response is recent historical comparison data, not a long-term climate normal or proof of forecast accuracy.'
          };
        });
      }
    }

    if (needsAirQuality) {
      schedule('airQuality', 10 * 60 * 1000, async () => {
        const data = await loadAirQuality(false);
        if (!data?.current) throw new Error(state.airQualityError || 'Air-quality source did not return current values.');
        return {
          status: 'retrieved', source: 'Open-Meteo Air Quality API · CAMS global domain',
          retrievedAt: state.airQualityFetchedAt || null, location: state.location.name,
          current: {
            usAqi: data.current.us_aqi ?? null, pm2_5: data.current.pm2_5 ?? null,
            pm10: data.current.pm10 ?? null, ozone: data.current.ozone ?? null,
            nitrogenDioxide: data.current.nitrogen_dioxide ?? null,
            sulphurDioxide: data.current.sulphur_dioxide ?? null
          },
          timezone: data.timezone || null
        };
      });
    }

    if (needsTraffic) {
      schedule('nearbyTrafficContext', 5 * 60 * 1000, async () => {
        const url = 'https://api.reclaim.city/traffic/v1/near?lat=' +
          encodeURIComponent(state.location.lat) + '&lon=' + encodeURIComponent(state.location.lon) + '&radius=5000';
        const data = await getJSON(url);
        const alerts = Array.isArray(data.alerts) ? data.alerts : [];
        const speeds = Array.isArray(data.speeds) ? data.speeds : [];
        return {
          status: 'retrieved', city: data.city || null, fetchedAt: data.freshness?.source_updated || null,
          activeAlertCount: alerts.length, observedBusRoadSegments: speeds.length,
          cityMedianBusSpeedKph: data.city_median_kmph_now ?? null,
          alertExamples: alerts.slice(0, 5), speedExamples: speeds.slice(0, 5),
          limitation: 'Traffic values may describe public-bus samples and police alerts, not all vehicles or every road.'
        };
      });
    }

    await Promise.allSettled(tasks);

    const loaded = {
      weather: {
        status: state.weather ? (state.weatherRefreshError ? 'last successful forecast retained; latest refresh failed' : 'loaded') : 'not loaded',
        source: 'Open-Meteo forecast grid', selectedLocation: state.location?.name || null,
        retrievedAt: state.weatherFetchedAt || null
      },
      airQuality: state.airQuality ? {
        status: 'loaded', retrievedAt: state.airQualityFetchedAt || null,
        current: { usAqi: state.airQuality.current?.us_aqi ?? null, pm2_5: state.airQuality.current?.pm2_5 ?? null, pm10: state.airQuality.current?.pm10 ?? null }
      } : { status: state.airQualityError ? 'unavailable' : 'not loaded in this session', error: state.airQualityError || null },
      ocean: state.ocean ? { status: 'loaded', retrievedAt: state.oceanFetchedAt || null, current: state.ocean.current || null } : { status: state.oceanError ? 'unavailable' : 'not loaded in this session', error: state.oceanError || null },
      cyclone: {
        status: state.cycloneOffline ? 'cached offline data' : state.cycloneFetchedAt ? 'loaded' : 'not loaded in this session',
        fetchedAt: state.cycloneFetchedAt || null, sourceStatuses: (state.cycloneSources || []).slice(0, 8),
        records: (state.cycloneRecords || []).slice(0, 5).map(row => ({ title: row.title, source: row.source, kind: row.kind, status: row.status, area: row.area, issuedAt: row.issuedAt }))
      },
      multiHazard: {
        status: state.hazardOffline ? 'cached offline data' : state.hazardFetchedAt ? 'loaded' : 'not loaded in this session',
        fetchedAt: state.hazardFetchedAt || null,
        records: (state.hazardRecords || []).slice(0, 5).map(row => ({ title: row.title, source: row.source, hazard: row.hazard, severity: row.severity, area: row.area, issuedAt: row.issuedAt }))
      },
      floodInventory: state.floodIntelData ? {
        status: 'loaded', inventoryCount: state.floodIntelData.inventoryCount ?? null,
        geocodedCount: state.floodIntelData.geocodedCount ?? null, ungeocodedCount: state.floodIntelData.ungeocodedCount ?? null
      } : { status: 'not loaded in this session' },
      river: state.riverIntelData ? { status: 'loaded', recordCount: (state.riverIntelData.records || []).length, note: state.riverIntelData.note || null } : { status: 'not loaded in this session' },
      infrastructure: state.infrastructureIntelData ? {
        status: 'loaded', waterwaysCount: (state.infrastructureIntelData.waterways || []).length,
        waterBodiesCount: (state.infrastructureIntelData.waterBodies || []).length, mappedFeatureCount: (state.infrastructureIntelData.osmFeatures || []).length
      } : { status: 'not loaded in this session' },
      ensemble: state.ensembleData ? { status: 'loaded', models: state.ensembleData.map(model => ({ name: model.name, id: model.id, members: model.members || null })) } : { status: 'not loaded in this session' },
      traffic: state.trafficContext ? {
        status: state.trafficContextError ? 'refresh failed; last state may be stale' : 'loaded',
        city: state.trafficContext.city || null, fetchedAt: state.trafficFetchedAt || null
      } : { status: state.trafficContextError ? 'unavailable' : 'not loaded in this session', error: state.trafficContextError || null },
      sourceAndValidationRegistry: state.intelHubData ? { status: 'loaded', checkedAt: state.intelHubFetchedAt || null, summary: state.intelHubData.summary || {} } : { status: 'not loaded in this session' }
    };
    return {
      selectedLocation: state.location?.name || null, retrievedAt: new Date().toISOString(),
      evidenceFetchedForThisQuestion: Object.keys(evidence), onDemand: evidence,
      alreadyLoadedModules: loaded,
      reasoningRule: 'Synthesize only evidence supplied here. Check source type, timestamps, spatial match, units, quality flags and coverage before comparing modules. Treat missing modules as not loaded or unavailable, never as zero or safe. Cascading-hazard links are hypotheses unless directly validated.'
    };
  }

  async function aiContext(question='') {
    const q=String(question||'').toLowerCase();
    const needsRiver=/\b(river|water.?level|gauge|station observation|flood)\b/.test(q);
    const interconnectedModuleEvidence = await collectInterconnectedResearchEvidence(question);
    const databaseContext={
      riverObservations:[],
      riverStatus:needsRiver?'not loaded':'not requested for this question',
      officialAlerts:[],
      officialAlertStatus:'not queried'
    };
    if(state.supabase){
      if(needsRiver){
        try{
          const stationRows=await loadResearchStationObservations();
          databaseContext.riverObservations=stationRows.slice(-18).map(row=>({
            station:row.station,agency:row.agency,district:row.district,river:row.river,
            observedAtLocal:row.observed_at_local,waterLevelM:row.water_level_m,
            qualityFlags:row.quality_review_flags,sourceFile:row.source_file,
            distanceFromSelectedLocationKm:state.researchNearestStation?.distanceKm
          }));
          databaseContext.riverStatus=databaseContext.riverObservations.length?'stored observations returned':'no station observations returned';
        }catch(error){
          databaseContext.riverStatus='query failed: '+String(error?.message||error).slice(0,180);
          console.warn('Could not load station observations for Research AI:',error?.message||error);
        }
      }
      try{
        const now=new Date().toISOString();
        const alerts=await state.supabase.from('official_alerts')
          .select('source_agency,hazard_type,severity,headline,description,affected_area,issued_at,expires_at,alert_status,source_url,original_message,original_description,original_instruction,source_sender,urgency,certainty,cap_status,cap_msg_type,source_identifier,onset_at,source_sent_at,ingested_at')
          .eq('alert_status','active').eq('cap_status','Actual')
          .gt('expires_at',now).neq('cap_msg_type','Cancel')
          .order('issued_at',{ascending:false}).limit(12);
        if(alerts.error)throw alerts.error;
        databaseContext.officialAlerts=(alerts.data||[]).map(item=>({
          ...item,recordStatus:'active · CAP Actual · expiry in future'
        }));
        databaseContext.officialAlertStatus='queried successfully; '+databaseContext.officialAlerts.length+' verified-active CAP records returned';
      }catch(error){
        databaseContext.officialAlertStatus='could not verify saved CAP records: '+String(error?.message||error).slice(0,180);
        console.warn('Could not load verified official-alert context for Research AI:',error?.message||error);
      }
    }else{
      databaseContext.officialAlertStatus='Supabase is not configured; alert status unknown';
    }

    const cycloneRecords=state.cycloneRecords||[];
    databaseContext.historicalCyclones=cycloneRecords.filter(r=>r.kind==='historical_track').slice(0,12).map(r=>({
      title:r.title,season:r.season,source:r.source,start:r.issuedAt,end:r.expiresAt,
      maxWindKt:r.maxWindKt,minPressureHpa:r.minPressureHpa,description:r.description,
      trackPoints:(r.track||[]).length,
      track:(r.track||[]).filter((p,i,a)=>i===0||i===a.length-1||i%Math.max(1,Math.floor(a.length/5))===0).slice(0,6)
    }));
    databaseContext.cycloneOfficialAlerts=cycloneRecords.filter(r=>r.kind==='official_alert').slice(0,10);
    databaseContext.cycloneGlobalEvents=cycloneRecords.filter(r=>r.kind==='global_event').slice(0,10);
    databaseContext.currentCycloneTracks=cycloneRecords.filter(r=>r.kind==='official_track').slice(0,5).map(r=>({
      title:r.title,source:r.source,severity:r.severity,issuedAt:r.issuedAt,
      latestWindKmph:r.latestWindKmph,observedTrack:(r.track||[]).slice(-6),
      forecastTrack:(r.forecastTrack||[]).slice(0,6)
    }));

    const daily=state.weather?.daily||{};
    const dailyTime=daily.time||[];
    const currentDate=String(state.weather?.current?.time||'').slice(0,10);
    const todayIndex=dailyTime.findIndex(date=>date>=currentDate);
    const graphHourly=state.weather?.hourly||{};
    const hourlyTimes=graphHourly.time||[];
    const foundHourly=hourlyTimes.findIndex(time=>time>=String(state.weather?.current?.time||''));
    const hourlyStart=foundHourly>=0?foundHourly:0;
    const researchGraphData={
      dailyOutlook:todayIndex>=0?Array.from({length:Math.min(7,dailyTime.length-todayIndex)},(_,offset)=>todayIndex+offset).map(i=>({
        date:dailyTime[i],maxTempC:daily.temperature_2m_max?.[i],minTempC:daily.temperature_2m_min?.[i],
        rainMm:daily.precipitation_sum?.[i],rainChancePercent:daily.precipitation_probability_max?.[i],
        maxWindKmh:daily.wind_speed_10m_max?.[i]
      })) : [],
      nextHours:hourlyTimes.length?hourlyTimes.slice(hourlyStart,hourlyStart+12).map((time,j)=>({
        time,temperatureC:graphHourly.temperature_2m?.[hourlyStart+j],
        precipitationMm:graphHourly.precipitation?.[hourlyStart+j],
        rainChancePercent:graphHourly.precipitation_probability?.[hourlyStart+j],
        windKmh:graphHourly.wind_speed_10m?.[hourlyStart+j]
      })): []
    };
    const dataset=state.dataset;
    const uploadedDataset=dataset?{
      name:dataset.name,rowCount:dataset.rows.length,columns:dataset.columns.slice(0,30),
      columnProfiles:Object.fromEntries(Object.entries(dataset.columnProfiles||{}).slice(0,20)),
      numericSummary:Object.fromEntries(Object.entries(dataset.summary||{}).slice(0,20)),
      weatherReport:classifyWeatherDataset(dataset),
      sampleRows:dataset.rows.slice(0,8).map(row=>Object.fromEntries(Object.entries(row).slice(0,20)))
    }:null;
    return {
      location:state.location,
      responseLanguage:currentLanguage(),
      retrievedAt:new Date().toISOString(),
      timezone:selectedTimeZone(),
      interconnectedModuleEvidence,
      geographicCoverage:{
        userQuestionRequestsNationwide:/\b(all india|whole india|nationwide|pan india|across india|india-wide)\b/i.test(question),
        selectedWeatherLocation:state.location?.name||null,
        selectedWeatherCoordinates:state.location?{latitude:state.location.lat,longitude:state.location.lon}:null,
        weatherCoverage:'Selected location only; a point forecast must not be generalized to India.',
        officialAlertCoverage:'Up to 12 verified-active CAP Actual records returned by the current database query; this is not proof that the national alert feed is complete or that no other alerts exist.',
        cycloneCoverage:'Only cyclone records currently loaded in the application state; feed completeness and freshness must be verified before making absence claims.',
        nationwideWeatherCoverage:'No nationwide gridded weather summary is included in this Research AI context.'
      },
      weatherRetrievedAt:state.weatherFetchedAt||null,
      weatherRefreshError:state.weatherRefreshError||null,
      researchGraphData,
      current:state.weather?.current||null,
      daily:state.weather?.daily||null,
      elevationM:state.elevation,
      screeningIndicators:state.alertMetrics,
      databaseContext,
      researchAssistantGuidelines:[
        'Speak like a clear, patient scientific research assistant: answer the exact question first, then explain the reason in everyday English.',
        'Define technical terms briefly and use a concrete example when it helps. Match the depth to the question; do not turn every answer into a long report.',
        'Use only values present in the supplied context. Never invent measurements, dates, station readings, graph values, sources, citations or alert status.',
        'GEOGRAPHIC SCOPE IS MANDATORY: the weather forecast in this context covers only the selected location and must never be described as conditions across India. If the user asks about all India, explicitly say that nationwide weather coverage is not supplied unless a genuinely nationwide dataset with its own timestamps and spatial coverage is present. Do not extrapolate Chennai or any selected point to other states or regions.',
        'Never claim there is no active cyclone, no cyclone forming, no flood threat, no storm-surge threat, or no warning merely because a list/array is empty, a query returns zero rows, a source was not requested, or a feed is missing/stale/partial. Say UNKNOWN / NOT VERIFIED and identify the source coverage and last successful retrieval. Only make an absence statement when a current, authoritative, geographically relevant, demonstrably complete source explicitly supports it; otherwise direct users to IMD/INCOIS and relevant state agencies.',
        'The official-alert context is a limited query of up to 12 active CAP Actual records from the database, not a complete national bulletin inventory. It may show alerts for other regions and may omit records beyond the query limit or due to ingestion delays. Do not say there are no alerts for a place unless the queried source and coverage support that conclusion.',
        'The cyclone arrays are records currently loaded in application memory. An empty historical/current cyclone array is not proof of no cyclone. Distinguish historical tracks, current observed tracks, forecast tracks, GDACS global events and official IMD advisories; report freshness and source status if supplied. Do not state that a cyclone has ended or that no cyclone threatens India without verified current authoritative evidence.',
        'For every environmental value, distinguish direct station observations, satellite retrievals, reanalysis, model forecasts and derived indicators. Never describe a forecast-grid value as a ground measurement.',
        'State the source, location, time period, unit and retrieval time when they matter. If a source timestamp is old or unavailable, say so.',
        'Explain uncertainty, missing data and quality flags. A missing, stale or failed feed is unknown, not evidence that a hazard is absent.',
        'Treat official warnings as active only when the stored CAP record is explicitly Actual and unexpired; cancelled, expired or unknown records must never be described as active.',
        'Do not claim that correlation proves causation. Explain plausible mechanisms as possibilities unless the supplied evidence establishes them.',
        'For climate claims, require an appropriate long-term, quality-controlled record and reference period; do not infer climate trends from a short forecast.',
        'When a graph is requested, interpret only the chart data supplied by the application. Never make up a graph or claim that a graph was plotted if no valid data series exists.',
        'When interconnectedModuleEvidence is supplied, combine relevant modules only after checking timestamps, spatial proximity, source type, units and quality flags. Distinguish a source that was retrieved for this question from one merely loaded earlier in the session. Explain when two datasets are not directly comparable. Treat missing or not-loaded modules as unknown, not as zero or safe.',
        'For flood and landslide questions, connect rainfall, terrain, river and mapped infrastructure context only as evidence permits. A mapped drain or road is not proof of hydraulic capacity, blockage, condition or failure; a historical flood inventory is not a validation set unless event locations and held-out predictions are independently verified.',
        'Keep emergency information educational. Direct users to the responsible official authority for protective instructions; FORECASTRA is not an emergency-warning service.'
      ],
      dataCatalog:{
        weatherForecast:{
          status:state.weather?(state.weatherRefreshError?'last successful data retained; latest refresh failed':'loaded'):'not loaded',
          provider:'Open-Meteo',dataType:'modelled forecast grid',
          retrievedAt:state.weatherFetchedAt||null,timezone:selectedTimeZone(),
          variables:['temperature','precipitation','precipitation probability','wind speed','humidity','cloud cover']
        },
        riverStationObservations:{
          status:databaseContext.riverStatus,dataType:'stored station observations',
          station:state.researchNearestStation?.name||null,
          distanceKm:state.researchNearestStation?.distanceKm??null,
          latestObservation:databaseContext.riverObservations.at(-1)?.observedAtLocal||null,
          qualityFlagsIncluded:true
        },
        officialAlerts:{
          status:databaseContext.officialAlertStatus,
          recordCount:databaseContext.officialAlerts.length
        },
        uploadedDataset:{
          status:dataset?'loaded':'no dataset loaded',
          fileName:dataset?.name||null,rowCount:dataset?.rows?.length||0
        }
      },
      uploadedWeatherDocument:state.weatherDocument?{
        name:state.weatherDocument.name,kind:state.weatherDocument.kind,
        dates:state.weatherDocument.dates,units:state.weatherDocument.units,
        findings:state.weatherDocument.findings,extractedText:String(state.weatherDocument.excerpt||'').slice(0,1800)
      }:null,
      uploadedDataset
    };
  }
  
  function userRequestedGraph(question){
    return /\b(graph|chart|plot|visuali[sz]e|draw|show.*trend|plot.*trend)\b/i.test(String(question||''));
  }
  function buildRequestedResearchGraph(question){
    const q=String(question||'').toLowerCase();
    const weather=state.weather;
    const daily=weather?.daily||{};
    const hourly=weather?.hourly||{};
    const todayIndex=currentDailyIndex(daily);
    const selectedLocation=state.location?.name||'selected location';
    const retrievedAt=new Date().toLocaleString(languageLocale(),{timeZone:selectedTimeZone()});
    const isWeekly=/\b(next week|7.?day|seven.?day|weekly)\b/.test(q);
    const isHourly=/\b(hourly|by hour|each hour|next 24|next 48|24.?hour|48.?hour)\b/.test(q);
    const sourceForecast='Open-Meteo forecast grid · '+selectedLocation+' · retrieved '+retrievedAt+' · modelled forecast values, not ground-station measurements';
    const variableRules=[
      {id:'probability',pattern:/\b(rain chance|chance of rain|rain probability|precipitation probability|probability)\b/,daily:'precipitation_probability_max',hourly:'precipitation_probability',label:'Precipitation probability',unit:'%',kind:'line',color:'#70d6b1'},
      {id:'rain',pattern:/\b(rain|rainfall)\b/,daily:'rain_sum',hourly:'rain',label:'Rainfall',unit:'mm',kind:'bar',color:'#35a9d5'},
      {id:'precipitation',pattern:/\b(precipitation|precip)\b/,daily:'precipitation_sum',hourly:'precipitation',label:'Total precipitation',unit:'mm',kind:'bar',color:'#35a9d5'},
      {id:'temperature',pattern:/\b(temperature|temp|hot|cold)\b/,daily:'temperature_2m_max',hourly:'temperature_2m',label:'Temperature',unit:'°C',kind:'line',color:'#35c8e5'},
      {id:'wind',pattern:/\b(wind|gust)\b/,daily:'wind_speed_10m_max',hourly:'wind_speed_10m',label:'Wind speed',unit:'km/h',kind:'line',color:'#e5a13b'},
      {id:'humidity',pattern:/\b(humidity|moisture in air)\b/,daily:'relative_humidity_2m_mean',hourly:'relative_humidity_2m',label:'Relative humidity',unit:'%',kind:'line',color:'#70d6b1'},
      {id:'cloud',pattern:/\b(cloud|cloudiness)\b/,daily:'cloud_cover_mean',hourly:'cloud_cover',label:'Cloud cover',unit:'%',kind:'line',color:'#ad91e8'}
    ];
    let selected=variableRules.find(rule=>rule.pattern.test(q));
    if(!selected&&/\b(weather|forecast|conditions)\b/.test(q))selected=variableRules.find(rule=>rule.id==='temperature');
    const dataset=state.dataset;
    if(dataset&&(/\b(dataset|uploaded file|uploaded data|csv|spreadsheet)\b/.test(q)||dataset.numeric.some(column=>q.includes(column.toLowerCase())))){
      const requested=dataset.numeric.find(column=>q.includes(column.toLowerCase()))||dataset.numeric[0];
      if(requested){
        const xColumn=dataset.columns.find(column=>/date|time|timestamp/i.test(column));
        const sortedRows=dataset.rows.map((row,index)=>({row,index,x:xColumn?row[xColumn]:index+1,y:datasetNumber(row[requested])})).filter(item=>item.y!==null);
        if(!sortedRows.length)return null;
        if(xColumn)sortedRows.sort((a,b)=>String(a.x).localeCompare(String(b.x),undefined,{numeric:true}));
        const step=Math.max(1,Math.ceil(sortedRows.length/400));
        const rows=sortedRows.filter((_,index)=>index%step===0).slice(0,400);
        const temporal=!!xColumn;
        const labels=rows.map((item,index)=>String(item.x??index+1));
        const numericCategory=!temporal&&rows.length<=30;
        return {title:'Uploaded dataset · '+requested,source:dataset.name+' · '+rows.length+' valid plotted rows from '+dataset.rows.length+' total rows · missing values excluded · '+(temporal?'ordered by '+xColumn:'source row order; no date column was found'),type:temporal?'line':'bar',labels,datasets:[{label:requested,data:rows.map(item=>item.y),borderColor:'#70d6b1',backgroundColor:temporal?'rgba(112,214,177,.14)':'rgba(112,214,177,.58)',fill:temporal,tension:0,pointRadius:temporal?1:2,borderWidth:2}],options:{scales:{y:{title:{display:true,text:requested},beginAtZero:!temporal&&rows.every(item=>item.y>=0)},x:{ticks:{maxTicksLimit:10,autoSkip:true}}}}};
      }
    }
    if(/\b(river|water.?level|ground.?station|station observation)\b/.test(q)){
      if(!state.researchStationRows?.length||!state.researchNearestStation||state.researchNearestStation.distanceKm>150)return null;
      const rows=[...state.researchStationRows].filter(row=>Number.isFinite(Number(row.water_level_m))&&row.observed_at_local).sort((a,b)=>String(a.observed_at_local).localeCompare(String(b.observed_at_local)));
      if(!rows.length)return null;
      const nearest=state.researchNearestStation;
      return {title:'Ground-station river water-level observations',source:nearest.name+' · '+(nearest.district||'Tamil Nadu')+' · '+nearest.distanceKm.toFixed(1)+' km away · '+rows.length+' recorded observations · latest stored '+rows[rows.length-1].observed_at_local+' · station measurements, not forecast-grid estimates · quality flags are retained for review',type:'line',labels:rows.map(row=>row.observed_at_local),datasets:[{label:'Observed river water level (m)',data:rows.map(row=>Number(row.water_level_m)),borderColor:'#70d6b1',backgroundColor:'rgba(112,214,177,.10)',fill:false,tension:0,pointRadius:2,borderWidth:2}],options:{scales:{y:{title:{display:true,text:'Water level (m)'}}}}};
    }
    if(!weather?.daily||!weather?.hourly||!selected)return null;
    if(isHourly){
      const start=currentHourlyIndex(weather),end=Math.min((hourly.time||[]).length,start+(/\b(next 24|24.?hour)\b/.test(q)?24:48));
      const indices=Array.from({length:Math.max(0,end-start)},(_,i)=>start+i);
      const times=indices.map(i=>hourly.time[i]);
      const dataFor=key=>indices.map(i=>hourly[key]?.[i]??null);
      const series=[];
      if(selected.id==='temperature'&&/\b(min(?:imum)?\s*(?:\/|and|&)\s*max(?:imum)?|range)\b/.test(q)){
        series.push({label:'Temperature (°C)',data:dataFor('temperature_2m'),borderColor:selected.color,fill:false,tension:0,pointRadius:0});
      }else series.push({label:selected.label+' ('+selected.unit+')',data:dataFor(selected.hourly),borderColor:selected.color,backgroundColor:selected.kind==='bar'?'rgba(53,169,213,.58)':selected.color+'22',fill:selected.kind==='line',tension:0,pointRadius:0,borderWidth:2});
      if(!series.some(item=>item.data.some(value=>value!==null)))return null;
      return {title:'Hourly '+selected.label.toLowerCase()+' · '+indices.length+' forecast hours',source:sourceForecast,type:selected.kind,labels:hourlyAxisLabels(times),datasets:series,options:{scales:{y:{beginAtZero:selected.id!=='temperature',min:selected.id==='probability'||selected.id==='humidity'||selected.id==='cloud'?0:undefined,max:selected.id==='probability'||selected.id==='humidity'||selected.id==='cloud'?100:undefined,title:{display:true,text:selected.label+' ('+selected.unit+')'}}}}};
    }
    const count=isWeekly?7:3;
    const indices=Array.from({length:Math.min(count,Math.max(0,(daily.time||[]).length-todayIndex))},(_,i)=>todayIndex+i);
    if(!indices.length)return null;
    const labels=dailyAxisLabels(daily,indices);
    let datasets=[];
    if(selected.id==='temperature'){
      datasets=[
        {label:'Minimum temperature (°C)',data:indices.map(i=>daily.temperature_2m_min?.[i]??null),borderColor:'#35c8e5',fill:false,tension:0,pointRadius:3,borderWidth:2},
        {label:'Maximum temperature (°C)',data:indices.map(i=>daily.temperature_2m_max?.[i]??null),borderColor:'#f4ad62',fill:false,tension:0,pointRadius:3,borderWidth:2}
      ];
    }else{
      datasets=[{label:selected.label+' ('+selected.unit+')',data:indices.map(i=>daily[selected.daily]?.[i]??null),borderColor:selected.color,backgroundColor:selected.kind==='bar'?selected.color+'99':selected.color+'22',fill:selected.kind==='line',tension:0,pointRadius:3,borderWidth:2}];
    }
    if(!datasets.some(dataset=>dataset.data.some(value=>value!==null)))return null;
    return {title:(isWeekly?'Seven-day':'Three-day')+' '+selected.label.toLowerCase()+' forecast',source:sourceForecast,type:selected.id==='rain'?'bar':'line',labels,datasets,options:{scales:{y:{beginAtZero:['rain','probability','wind','humidity','cloud'].includes(selected.id),min:['probability','humidity','cloud'].includes(selected.id)?0:undefined,max:['probability','humidity','cloud'].includes(selected.id)?100:undefined,title:{display:true,text:selected.label+' ('+selected.unit+')'}}}}};
  }
  async function sendAIMessage(forcedText) {
    const input=$('chatInput');const question=String(forcedText??input?.value??'').trim();if(!question||state.aiBusy)return;
    const previousAnswer=[...state.chat].reverse().find(item=>item.role==='assistant')?.content||'';
    const wantsShortExplanation=/^(?:please\s+)?(?:explain(?:\s+it)?\s+(?:more\s+)?short(?:ly)?|make\s+(?:it|this)\s+shorter|shorten\s+(?:it|that)|in\s+short|summari[sz]e\s+(?:it\s+)?briefly|explain\s+briefly)[.!?\s]*$/i.test(question);
    if(wantsShortExplanation&&!previousAnswer){
      if(input){input.value='';input.style.height='auto';}
      addChatMessage('user',question);state.chat.push({role:'user',content:question});
      const notice='There is no earlier answer to shorten yet. Ask me a question first, then say “explain more short”.';
      addChatMessage('assistant',notice);state.chat.push({role:'assistant',content:notice});
      return;
    }
    const aiQuestion=wantsShortExplanation
      ? 'Rewrite your immediately previous answer as a short, easy-to-understand explanation. Keep only the most important points, use 2–4 concise bullet points or 2–3 short sentences, and avoid unnecessary detail. Do not add facts that were not in the previous answer.'
      : question;
    if(input){input.value='';input.style.height='auto';}
    state.chat.push({role:'user',content:question});localStorage.setItem('forecastraResearchChat',JSON.stringify(state.chat.slice(-60)));addChatMessage('user',question);
    try {
      await persistSupabaseResearchMessage('user',question);
    } catch(error) {
      console.warn('Research message remains in this browser only; Supabase save failed:',error.message);
    }
    const pending=addChatMessage('assistant','');
    pending.classList.add('thinking-bubble');
    pending.innerHTML='<div class="thinking-head"><span class="thinking-orbit"><i></i></span><div><strong>Thinking</strong><span class="thinking-dots"><i></i><i></i><i></i></span><p data-thinking-stage>Gathering the latest environmental context…</p></div></div><div class="thinking-steps"><div class="thinking-step active" data-step="context"><span class="step-mark">01</span><span><strong>Understanding your question</strong><small>Reading your request and selected location</small></span><b>IN PROGRESS</b></div><div class="thinking-step" data-step="data"><span class="step-mark">02</span><span><strong>Checking available data</strong><small>Weather, forecast and connected Supabase records</small></span><b>WAITING</b></div><div class="thinking-step" data-step="model"><span class="step-mark">03</span><span><strong>Generating the answer</strong><small>Waiting for the configured AI provider</small></span><b>WAITING</b></div></div>';
    const setThinkingStage=(stage,activeStep)=>{
      const label=pending.querySelector('[data-thinking-stage]');if(label)label.textContent=stage;
      pending.querySelectorAll('.thinking-step').forEach((item,index)=>{
        const active=index===activeStep,done=index<activeStep;
        item.classList.toggle('active',active);item.classList.toggle('done',done);
        const stateLabel=item.querySelector('b');if(stateLabel)stateLabel.textContent=done?'COMPLETE':active?'IN PROGRESS':'WAITING';
      });
    };
    state.aiBusy=true;if($('chatSend'))$('chatSend').disabled=true;
    if(state.listening)stopListening();
    try{
      const wantsGraph=userRequestedGraph(question);
      const needsWeatherRefresh=wantsGraph||/\b(current|currently|today|now|weather|forecast|rain|rainfall|temperature|wind|humidity|selected location|local conditions)\b/i.test(question);
      setThinkingStage(needsWeatherRefresh?'Refreshing relevant weather context…':'Gathering saved environmental research context…',1);
      if(needsWeatherRefresh){
        try { await loadWeather(); }
        catch(error) {
          state.weatherRefreshError=error?.message||'Latest weather refresh failed';
          console.warn('Research AI will retain the last successful weather context:',state.weatherRefreshError);
        }
      }
      const context=await aiContext(question);
      const graphSpec=wantsGraph?buildRequestedResearchGraph(question):null;
      setThinkingStage('Sending your question to the configured AI service…',2);
      const data=await getJSON('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:aiQuestion,context,history:state.chat.slice(-9,-1).map(item=>({role:item.role,content:item.content.slice(0,2500)})),language:currentLanguage(),responseDepth:$('aiResponseDepth')?.value||state.responseDepth||'standard',requestType:graphSpec?'advanced_graph':'research_ai'})});
      pending.classList.remove('thinking-bubble');
      state.activeAIProvider=data.provider||'groq';
      state.config.groqConfigured=state.activeAIProvider==='groq';
      const connectionStatus=$('aiConnectionStatus');
      if(connectionStatus){
        connectionStatus.textContent=state.activeAIProvider==='openrouter'?'OPENROUTER FALLBACK ACTIVE':'GROQ ACTIVE';
        connectionStatus.classList.remove('off');
        connectionStatus.classList.toggle('warn',state.activeAIProvider==='openrouter');
        connectionStatus.title=state.activeAIProvider==='openrouter'?'Groq was unavailable; OpenRouter answered this request.':'Answered by Groq.';
      }
      const finalAnswer=wantsGraph&&!graphSpec?data.answer+'\\n\\nI could not find enough suitable data to draw that graph. Try asking for a weather, rainfall, temperature, wind, river-level or uploaded-dataset graph.':data.answer;
      pending.innerHTML=formatAssistantText(finalAnswer);
      if(graphSpec)attachInlineResearchChart(pending,graphSpec);
      state.chat.push({role:'assistant',content:finalAnswer,...(graphSpec?{chartSpec:graphSpec}:{})});localStorage.setItem('forecastraResearchChat',JSON.stringify(state.chat.slice(-60)));
      try {
        await persistSupabaseResearchMessage('assistant',finalAnswer);
      } catch(error) {
        console.warn('Research reply remains in this browser only; Supabase save failed:',error.message);
      }
      if(state.talkMode&&state.settings.autoSpeak) speakAnswer(finalAnswer);
    }catch(error){
      state.activeAIProvider='none';
      state.config.groqConfigured=false;
      const connectionStatus=$('aiConnectionStatus');if(connectionStatus){connectionStatus.textContent='AI PROVIDERS UNAVAILABLE';connectionStatus.classList.add('off');connectionStatus.classList.remove('warn');}
      pending.textContent=error.code==='DAILY_LIMIT_REACHED'?error.message:`I could not complete that request: ${error.message}`;state.chat.push({role:'assistant',content:pending.textContent});localStorage.setItem('forecastraResearchChat',JSON.stringify(state.chat.slice(-60)));statusToast(error.message,true);
    }
    finally{state.aiBusy=false;if($('chatSend'))$('chatSend').disabled=false;if(state.talkMode&&!window.speechSynthesis?.speaking)startListening(true);}
  }
  function voiceStatus(message,error=false){const node=$('voiceStatus');if(node){node.textContent=translateValue(message);node.style.color=error?'#f09a9a':'';}}
  function buildRecognition(){
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech)return null;
    const recognition=new Speech();recognition.lang=speechLocale();recognition.interimResults=true;recognition.continuous=false;
    recognition.onstart=()=>{state.listening=true;$('micButton')?.classList.add('listening');$('talkButton')?.classList.add('listening');voiceStatus(state.talkMode?'Talk mode listening…':'Listening… speak now');};
    recognition.onresult=event=>{let finalText='';let interim='';for(let i=event.resultIndex;i<event.results.length;i++){const piece=event.results[i][0].transcript;if(event.results[i].isFinal)finalText+=piece;else interim+=piece;}
      if(state.talkMode){if(finalText.trim())sendAIMessage(finalText.trim());else voiceStatus(interim||'Listening…');}
      else if($('chatInput')){$('chatInput').value=(finalText||interim).trim();voiceStatus(finalText?'Transcription ready · press Enter to send':'Listening…');}
    };
    recognition.onerror=event=>{state.listening=false;voiceStatus(`Microphone issue: ${event.error}`,true);};
    recognition.onend=()=>{state.listening=false;$('micButton')?.classList.remove('listening');$('talkButton')?.classList.remove('listening');if(state.talkMode&&!state.aiBusy){setTimeout(()=>{if(state.talkMode&&!state.listening&&!window.speechSynthesis?.speaking)startListening(true);},450);}else if(!state.talkMode)voiceStatus('Enter to send · Shift + Enter for a new line');};
    return recognition;
  }
  function startListening(forTalk=false){
    if(!state.settings.voice){voiceStatus('Voice features are disabled in Settings.',true);return;}
    if(!state.recognition)state.recognition=buildRecognition();
    if(!state.recognition){voiceStatus('Speech recognition is unavailable. Try Chrome or Edge over localhost or HTTPS.',true);return;}
    if(forTalk)state.talkMode=true;
    try{state.recognition.start();}catch(error){voiceStatus('Microphone is already active or unavailable.',true);}
  }
  function stopListening(){try{state.recognition?.stop();}catch{}state.listening=false;$('micButton')?.classList.remove('listening');$('talkButton')?.classList.remove('listening');}
  function availableSpeechVoices(){return window.speechSynthesis?.getVoices?.()||[];}
  function preferredSpeechVoice(){
    const voices=availableSpeechVoices(),selected=state.settings.speechVoice||'auto-female-en-IN';
    const languagePrefix=currentLanguage();
    const matchesLanguage=voice=>String(voice.lang||'').toLowerCase().startsWith(languagePrefix);
    if(selected!=='auto-female-en-IN'){
      const exact=voices.find(voice=>voice.name===selected);
      if(exact&&matchesLanguage(exact))return exact;
    }
    const languageVoices=voices.filter(matchesLanguage);
    const femaleHints=/female|woman|heera|aditi|raveena|priya|veena|samantha|zira|aria|jenny|sonia|kajal/i;
    return languageVoices.find(voice=>femaleHints.test(voice.name))
      ||languageVoices.find(voice=>/natural|online/i.test(voice.name))
      ||languageVoices[0]
      ||null;
  }
  function refreshAiVoiceSelector(){
    const select=$('aiVoiceSelect');if(!select)return;
    const voices=availableSpeechVoices(),chosen=state.settings.speechVoice||'auto-female-en-IN';
    const autoLabel=currentLanguage()==='ta'?'தேர்ந்தெடுத்த மொழிக்கான தானியங்கி குரல்'
      :currentLanguage()==='hi'?'चुनी गई भाषा के लिए स्वचालित आवाज़'
      :'Automatic voice for selected language';
    select.innerHTML='<option value="auto-female-en-IN">'+escapeHTML(autoLabel)+'</option>'
      +voices.map(voice=>'<option value="'+escapeHTML(voice.name)+'">'+escapeHTML(voice.name)+' · '+escapeHTML(voice.lang)+'</option>').join('');
    select.value=chosen;
    if(select.value!==chosen)select.value='auto-female-en-IN';
    const voice=preferredSpeechVoice(),status=$('aiVoiceStatus');
    if(status)status.textContent=voice
      ? (currentLanguage()==='ta'?'தேர்ந்தெடுக்கப்பட்ட குரல்: ':currentLanguage()==='hi'?'चुनी गई आवाज़: ':'Selected voice: ')+voice.name+' ('+voice.lang+'). '+(currentLanguage()==='ta'?'குரல் கிடைப்பது சாதனம் மற்றும் உலாவியைப் பொறுத்தது.':currentLanguage()==='hi'?'आवाज़ की उपलब्धता आपके डिवाइस और ब्राउज़र पर निर्भर करती है।':'Voice availability depends on your browser/device.')
      : (currentLanguage()==='ta'?'இந்த மொழிக்கான குரல் உங்கள் உலாவியில் இல்லை.':currentLanguage()==='hi'?'आपके ब्राउज़र में इस भाषा की आवाज़ उपलब्ध नहीं है।':'No voice for this language was found in your browser.');
  }
  function speechFriendlyText(value){
    return String(value??'').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'$1').replace(/^#{1,6}\s*/gm,'').replace(/\*\*(.*?)\*\*/g,'$1').replace(/\*(.*?)\*/g,'$1').replace(/^\s*[-*•]\s+/gm,'').replace(/^\s*\d+[.)]\s+/gm,'').replace(/[|*_#<>]/g,' ').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim();
  }
  function speakAnswer(text){
    if(!window.speechSynthesis||!state.settings.voice)return;window.speechSynthesis.cancel();
    const voice=preferredSpeechVoice(),clean=speechFriendlyText(text);
    const sentences=clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[clean];const chunks=[];let part='';
    for(const sentence of sentences){const next=(part+' '+sentence).trim();if(next.length>230&&part){chunks.push(part);part=sentence.trim();}else part=next;}if(part)chunks.push(part);
    chunks.forEach((chunk,index)=>{const utterance=new SpeechSynthesisUtterance(chunk);if(voice){utterance.voice=voice;utterance.lang=voice.lang||speechLocale();}else utterance.lang=speechLocale();utterance.rate=.92;utterance.pitch=1.02;utterance.volume=1;if(index===chunks.length-1)utterance.onend=()=>{if(state.talkMode&&!state.aiBusy)startListening(true);};window.speechSynthesis.speak(utterance);});
  }
  function toggleTalkMode(){
    state.talkMode=!state.talkMode;
    const button=$('talkButton');if(button){button.classList.toggle('listening',state.talkMode);button.textContent=state.talkMode?'■ Stop talk mode':'◉ Talk mode';}
    if(state.talkMode){window.speechSynthesis?.cancel();voiceStatus('Talk mode on · speak after listening starts');startListening(true);}
    else{stopListening();window.speechSynthesis?.cancel();voiceStatus('Talk mode off · type or use microphone');}
  }

  function applySimpleNavigation(enabled, persist = true) {
    document.body.classList.toggle('simple-navigation', Boolean(enabled));
    const button = $('simpleNavigationToggle');
    if (button) {
      button.setAttribute('aria-pressed', String(Boolean(enabled)));
      button.setAttribute('aria-label', enabled ? 'Show Student Plus research tools' : 'Hide Student Plus research tools');
      const label = button.querySelector('span:last-child');
      if (label) label.textContent = enabled ? 'Show Student Plus' : 'Hide Student Plus';
    }
    if (persist) localStorage.setItem('forecastraSimpleNavigationV2', String(Boolean(enabled)));
    if (enabled && document.querySelector('.advanced-nav-group .nav-item.active')) navigate('Overview');
  }
  function bindNavigationAndHeader(){
    document.querySelectorAll('.nav-item').forEach(button=>{button.title=button.dataset.page||'';button.setAttribute('aria-label',button.dataset.page||'Navigation');button.addEventListener('click',()=>navigate(button.dataset.page));});
    document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>setInterfaceLanguage(button.dataset.language)));
    document.addEventListener('click',event=>{const button=event.target.closest('[data-go]');if(button)navigate(button.dataset.go);});
    $('locationSearch').addEventListener('submit',event=>{event.preventDefault();searchLocation($('locationQuery').value);});
    $('coordinatePill').addEventListener('click',()=>statusToast(`${state.location.name} · ${state.location.lat.toFixed(4)}, ${state.location.lon.toFixed(4)}`));
    $('collapseNav').addEventListener('click',()=>{const collapsed=!document.body.classList.contains('collapsed');document.body.classList.toggle('collapsed',collapsed);localStorage.setItem('forecastraNavCollapsed',String(collapsed));});
    $('simpleNavigationToggle')?.addEventListener('click',()=>applySimpleNavigation(!document.body.classList.contains('simple-navigation')));
    $('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('light');localStorage.setItem('forecastraTheme',document.body.classList.contains('light')?'light':'dark');});
    $('accountAccessButton')?.addEventListener('click',()=>{if(state.authSession?.user?.id||state.ownerPreviewAuthEmail)signOutOwnerPreview();else startOwnerPreviewGoogleSignIn();});
    $('openSidebar').addEventListener('click',()=>{$('sidebar').classList.add('open');$('mobileScrim').classList.add('show');});
    $('closeSidebar').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('mobileScrim').classList.remove('show');});
    $('mobileScrim').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('mobileScrim').classList.remove('show');});
  }
  async function startWorkspace(){
    if(state.appStarted)return;
    state.appStarted=true;
    const saved=JSON.parse(localStorage.getItem('forecastraSettings')||'{}');state.settings={...state.settings,...saved};state.settings.forecastDays=[7,14].includes(Number(state.settings.forecastDays))?Number(state.settings.forecastDays):7;state.settings.language=['en','ta','hi'].includes(state.settings.language)?state.settings.language:'en';try{const localChat=JSON.parse(localStorage.getItem('forecastraResearchChat')||'[]');if(Array.isArray(localChat))state.chat=localChat.filter(item=>item&&['user','assistant'].includes(item.role)&&typeof item.content==='string').slice(-60);}catch{state.chat=[];}
    if(localStorage.getItem('forecastraTheme')==='light')document.body.classList.add('light');
    if(new URLSearchParams(window.location.search).get('page')==='Notification')state.page='Notification';
    document.body.classList.toggle('collapsed',localStorage.getItem('forecastraNavCollapsed')==='true');
    const simpleNavigationSetting=localStorage.getItem('forecastraSimpleNavigationV2');
    applySimpleNavigation(simpleNavigationSetting===null || simpleNavigationSetting!=='false');
    bindNavigationAndHeader();applyInterfaceLanguage();clockTick();setInterval(clockTick,1000);setInterval(refreshDailyUsage,60*1000);updateAccountAccessButton();updateAccessBanner();updateTopLocation();
    if($('topTitle'))$('topTitle').textContent=state.page;
    if($('pageView')&&!$('pageView').children.length)$('pageView').innerHTML='<div class="content-card" style="margin:24px 0;text-align:center;padding:48px 20px"><div class="metric-foot" style="letter-spacing:.14em">LOADING</div><h2 style="margin:10px 0 6px">Fetching live weather for '+escapeHTML(state.location?.name||'your location')+'…</h2><p class="metric-foot">This usually takes a few seconds.</p></div>';
    restoreCycloneCache();restoreHazardCache();
    if (restoreWeatherCache()) {
      updateTopLocation();
      renderPage();
    }
    loadOfficialWarningsForNotifications().catch(error=>console.warn('Initial official-warning check failed:',error));
    setInterval(()=>{loadOfficialWarningsForNotifications().catch(error=>console.warn('Scheduled official-warning check failed:',error));},5*60*1000);
    await refreshDailyUsage();updateAccountAccessButton();updateAccessBanner();
    await refreshLocationData(false);
  }

  async function init(){
    const privateHome=initializePrivateHomeFromUrl();
    if(privateHome)state.location={name:privateHome.name,lat:privateHome.lat,lon:privateHome.lon};
    await loadConfig();
    await initializeWorkspacePreviewAuth();
    try{
      const returnPage=sessionStorage.getItem('forecastraWorkspaceReturnPage');
      if(typeof returnPage==='string'&&returnPage)state.page=returnPage;
      sessionStorage.removeItem('forecastraWorkspaceReturnPage');
    }catch{}
    await startWorkspace();
  }
  init().catch(error=>{console.error(error);statusToast(`FORECASTRA could not finish loading: ${error.message}`,true);renderPage();});
})();