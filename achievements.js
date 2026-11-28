(() => {
  const $ = id => document.getElementById(id);
  const categories = {certificates:'Certificates',testimonials:'Testimonials',awards:'Awards & recognition',moments:'Beyond work'};
  const tabs = [...document.querySelectorAll('[data-collection]')];
  const dialog = $('lightbox');
  const image = $('lightboxImage');
  const pane = $('viewer-viewport');
  const canvas = $('viewer-canvas');
  let records = [], collection = 'certificates', shown = 6;
  let viewerItems = [], viewerIndex = 0, zoom = 1, rotation = 0;
  let priorFocus = null, priorOverflow = '';
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  };
  const url = document => `assets/achievements/${document.folder}/${encodeURIComponent(document.file)}`;
  const year = record => record.date ? Number(record.date.slice(0,4)) : record.year || 0;
  const chronological = record => record.date ? Date.parse(`${record.date}T00:00:00Z`) : record.year ? Date.UTC(record.year,0,1) : 0;
  const dateLabel = record => record.date ? new Intl.DateTimeFormat('en-SG',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${record.date}T00:00:00Z`)) : record.year ? String(record.year) : '';
  function kind(record) {
    if (record.category === 'moments') return 'Personal moment';
    if (record.category === 'testimonials') return record.topic === 'Professional references' ? 'Recommendation' : record.topic === 'Client work' ? 'Client review' : 'Feedback & recognition';
    if (record.category === 'awards') return record.title.includes('Participation') ? 'Participation' : record.title.includes('Appointment') ? 'Appointment' : 'Recognition';
    return record.issuer === 'LinkedIn Learning' ? 'Course completion' : record.issuer === 'Scrum.org' ? 'Professional certification' : 'Certificate';
  }
  function filteredRecords() {
    const query = $('achievement-search').value.trim().toLocaleLowerCase();
    const topic = $('achievement-topic').value;
    const items = records.filter(record => record.category === collection && (!topic || record.topic === topic) && `${record.title} ${record.issuer} ${record.topic} ${record.description || ''} ${year(record) || ''}`.toLocaleLowerCase().includes(query));
    if ($('achievement-sort').value === 'newest') items.sort((a,b)=>chronological(b)-chronological(a));
    if ($('achievement-sort').value === 'title') items.sort((a,b)=>a.title.localeCompare(b.title));
    return items;
  }
  function card(record, list) {
    const button = make('button','credential-card');
    button.type = 'button';
    button.setAttribute('aria-label',`Open ${record.title}, ${record.issuer}${dateLabel(record) ? ', '+dateLabel(record) : ''}`);
    const preview = make('span',`credential-preview ${record.category === 'moments' ? 'moment-preview' : ''}`);
    const thumb = make('img');
    thumb.src = url(record.documents[0]);
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.decoding = 'async';
    if(record.imageFit) thumb.style.objectFit = record.imageFit;
    if(record.imagePosition) thumb.style.objectPosition = record.imagePosition;
    if(record.rotation) thumb.style.transform = `rotate(${record.rotation}deg) scale(.7)`;
    thumb.addEventListener('error',()=>{thumb.hidden=true;preview.classList.add('preview-unavailable');});
    preview.append(thumb,make('span','credential-open','Read original'));
    const body = make('span','credential-body');
    const meta = make('span','credential-meta');
    meta.append(make('span','',kind(record)),make('span','',dateLabel(record)));
    body.append(meta,make('span','credential-title',record.title),make('span','credential-issuer',record.issuer));
    const bottom = make('span','credential-bottom');
    bottom.append(make('span','credential-topic',record.topic),make('span','credential-pages',`${record.documents.length} ${record.documents.length === 1 ? 'document' : 'documents'}`));
    body.append(bottom);
    button.append(preview,body);
    button.addEventListener('click',()=>openRecord(record,list));
    return button;
  }
  function render() {
    const items = filteredRecords();
    $('achievement-cards').replaceChildren(...items.slice(0,shown).map(record=>card(record,items)));
    $('achievement-cards').setAttribute('aria-busy','false');
    $('achievement-empty').hidden = items.length > 0;
    const count = records.filter(record=>record.category === collection).length;
    const visible = Math.min(shown,items.length);
    $('achievement-status').textContent = `Showing ${visible} of ${items.length} · ${categories[collection]}${items.length !== count ? ' · Filtered' : ''}`;
    $('achievement-clear').hidden = !$('achievement-search').value && !$('achievement-topic').value;
    $('achievement-more').hidden = visible >= items.length;
    $('achievement-more').textContent = `Show ${Math.min(6,items.length-visible)} more`;
    updateProgress();
  }
  function setCollection(name, focusTab = false) {
    collection = name;
    shown = 6;
    $('achievement-search').value = '';
    $('achievement-sort').value = 'curated';
    tabs.forEach(tab=>{
      const active = tab.dataset.collection === name;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex = active ? 0 : -1;
      if(active && focusTab) tab.focus();
    });
    $('achievement-panel').setAttribute('aria-labelledby',`tab-${name}`);
    const topicSelect = $('achievement-topic');
    const all = make('option','','All topics'); all.value = '';
    topicSelect.replaceChildren(all);
    [...new Set(records.filter(record=>record.category === name).map(record=>record.topic))].sort().forEach(topic=>{
      const option=make('option','',topic);option.value=topic;topicSelect.append(option);
    });
    render();
  }
  function renderHighlights() {
    const highlights = records.filter(record=>record.category === 'testimonials' && record.featured && record.quote);
    $('recommendation-highlights').replaceChildren(...highlights.map(record=>{
      const article = make('article','recommendation-card');
      const top = make('div','recommendation-top');
      top.append(make('span','recommendation-brand','OCBC'),make('span','recommendation-label','Professional recommendation'));
      const quote = make('blockquote','',`“${record.quote}”`);
      const footer = make('div','recommendation-footer');
      const name = make('p','',record.issuer);
      const button = make('button','','Read recommendation');button.type='button';
      button.addEventListener('click',()=>openRecord(record,highlights));
      footer.append(name,button);article.append(top,quote,footer);
      return article;
    }));
  }
  function fitDocument() {
    if(!dialog.open || !image.naturalWidth || image.hidden) return;
    const sideways = (rotation % 180 + 180) % 180 !== 0;
    const naturalWidth = sideways ? image.naturalHeight : image.naturalWidth;
    const naturalHeight = sideways ? image.naturalWidth : image.naturalHeight;
    const fit = Math.min((pane.clientWidth-32)/naturalWidth,(pane.clientHeight-32)/naturalHeight,1);
    const factor = Math.max(.05,fit)*zoom;
    canvas.style.width = `${naturalWidth*factor}px`;
    canvas.style.height = `${naturalHeight*factor}px`;
    image.style.width = `${image.naturalWidth*factor}px`;
    image.style.height = `${image.naturalHeight*factor}px`;
    image.style.transform = `translate(-50%,-50%) rotate(${rotation}deg)`;
    $('zoomIn').disabled = zoom >= 4;
    $('zoomOut').disabled = zoom <= .5;
    $('zoomReset').textContent = zoom === 1 ? 'Fit' : `${Math.round(zoom*100)}% · Fit`;
  }
  function showDocument() {
    const {record,document,page} = viewerItems[viewerIndex];
    zoom=1;rotation=record.rotation || 0;
    $('viewer-title').textContent=record.title;
    $('viewer-category').textContent=`${categories[record.category]}${dateLabel(record) ? ' · '+dateLabel(record) : ''}`;
    $('viewer-issuer').textContent=record.issuer;
    $('viewer-description').textContent=`${record.description || ''}${record.documentLabels?.[page] ? ' · '+record.documentLabels[page] : ''}`;
    $('viewer-counter').textContent=`${viewerIndex+1} / ${viewerItems.length}`;
    $('viewer-prev').disabled=viewerIndex===0;
    $('viewer-next').disabled=viewerIndex===viewerItems.length-1;
    $('viewer-original').href=url(document);
    $('viewer-image-error').hidden=true;
    image.hidden=false;
    image.alt=`${record.title}${record.documents.length > 1 ? ' — page '+(page+1) : ''}`;
    image.src=url(document);
    pane.scrollTop=0;pane.scrollLeft=0;
    // load handles newly fetched images; this also fits a cached image immediately.
    if(image.complete && image.naturalWidth) fitDocument();
  }
  function openRecord(record,list) {
    viewerItems=list.flatMap(item=>item.documents.map((document,page)=>({record:item,document,page})));
    viewerIndex=viewerItems.findIndex(item=>item.record.id===record.id);
    if(viewerIndex<0)return;
    priorFocus=document.activeElement;
    priorOverflow=document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow='hidden';
    showDocument();
  }
  function moveDocument(direction) {
    const next=viewerIndex+direction;
    if(next<0 || next>=viewerItems.length)return;
    viewerIndex=next;showDocument();
  }
  image.addEventListener('load',fitDocument);
  image.addEventListener('error',()=>{image.hidden=true;$('viewer-image-error').hidden=false;});
  new ResizeObserver(fitDocument).observe(pane);
  $('lightboxClose').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{document.body.style.overflow=priorOverflow;if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});});
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  $('viewer-prev').addEventListener('click',()=>moveDocument(-1));
  $('viewer-next').addEventListener('click',()=>moveDocument(1));
  $('zoomIn').addEventListener('click',()=>{zoom=Math.min(4,zoom+.25);fitDocument();});
  $('zoomOut').addEventListener('click',()=>{zoom=Math.max(.5,zoom-.25);fitDocument();});
  $('zoomReset').addEventListener('click',()=>{zoom=1;fitDocument();});
  $('viewer-rotate').addEventListener('click',()=>{rotation=(rotation+90)%360;fitDocument();});
  dialog.addEventListener('keydown',event=>{
    if(event.ctrlKey || event.metaKey || event.altKey)return;
    if(event.key==='ArrowLeft'){event.preventDefault();moveDocument(-1);}
    if(event.key==='ArrowRight'){event.preventDefault();moveDocument(1);}
    if(event.key==='+' || event.key==='='){event.preventDefault();zoom=Math.min(4,zoom+.25);fitDocument();}
    if(event.key==='-'){event.preventDefault();zoom=Math.max(.5,zoom-.25);fitDocument();}
  });
  tabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>setCollection(tab.dataset.collection));
    tab.addEventListener('keydown',event=>{
      let target;
      if(event.key==='ArrowRight')target=(index+1)%tabs.length;
      if(event.key==='ArrowLeft')target=(index-1+tabs.length)%tabs.length;
      if(event.key==='Home')target=0;
      if(event.key==='End')target=tabs.length-1;
      if(target==null)return;
      event.preventDefault();setCollection(tabs[target].dataset.collection,true);
    });
  });
  $('achievement-search').addEventListener('input',()=>{shown=6;render();});
  $('achievement-topic').addEventListener('change',()=>{shown=6;render();});
  $('achievement-sort').addEventListener('change',()=>{shown=6;render();});
  $('achievement-clear').addEventListener('click',()=>{$('achievement-search').value='';$('achievement-topic').value='';shown=6;render();$('achievement-search').focus();});
  $('achievement-more').addEventListener('click',()=>{
    const previous = Math.min(shown,filteredRecords().length);
    shown+=6;render();
    $('achievement-cards').children[previous]?.focus();
  });
  async function load() {
    $('achievement-cards').setAttribute('aria-busy','true');
    $('achievement-retry').hidden=true;
    $('achievement-status').textContent='Loading the collection…';
    try {
      const [manifestResponse,catalog] = await Promise.all([
        fetch('assets/achievements/manifest.json'),
        fetch('assets/achievements/catalog.json').then(res=>res.ok?res.json():{entries:[]}).catch(()=>({entries:[]}))
      ]);
      if(!manifestResponse.ok)throw new Error(`Document index returned ${manifestResponse.status}`);
      const manifest=await manifestResponse.json();
      const covered=new Set();
      records=(catalog.entries || []).map(record=>({...record,documents:record.documents.filter(doc=>manifest[doc.folder]?.includes(doc.file))})).filter(record=>record.documents.length);
      records.forEach(record=>record.documents.forEach(doc=>covered.add(`${doc.folder}/${doc.file}`)));
      // New files still appear even before descriptive metadata has been added.
      Object.entries(manifest).forEach(([folder,files])=>files.forEach(file=>{
        if(covered.has(`${folder}/${file}`))return;
        records.push({id:`${folder}-${file}`,category:folder,title:file.replace(/\.[^.]+$/,'').replace(/[_-]/g,' '),issuer:'Supporting document',topic:'Other',documents:[{folder,file}]});
      }));
      Object.keys(categories).forEach(category=>{document.querySelector(`[data-count="${category}"]`).textContent=records.filter(record=>record.category===category).length;});
      renderHighlights();setCollection(collection);
    } catch(error) {
      $('achievement-status').textContent='The document collection could not load. Please try again.';
      $('achievement-cards').setAttribute('aria-busy','false');
      $('achievement-retry').hidden=false;
      console.error('Could not load achievement collection:',error);
    }
  }
  $('achievement-retry').addEventListener('click',load);
  load();
})();
