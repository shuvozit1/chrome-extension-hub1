-- Extension Hub Step 9 demo seed. Safe to rerun.

insert into public.categories (name,slug,icon,sort_order) values ('Productivity','productivity','⚡',10) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Developer Tools','developer-tools','⌘',20) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Education','education','🎓',30) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Social Media','social-media','💬',40) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Security','security','🛡',50) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Shopping','shopping','🛍',60) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Entertainment','entertainment','🎬',70) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.categories (name,slug,icon,sort_order) values ('Utilities','utilities','🧰',80) on conflict (name) do update set slug=excluded.slug, icon=excluded.icon, sort_order=excluded.sort_order;

insert into public.developers (name,description,website,email) values ('Northstar Labs','Independent browser-tool studio focused on practical productivity utilities.','https://example.com','support@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Pixel Forge','Developer utilities for modern web workflows.','https://example.com','hello@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('ClearPath Software','Small software team building understandable privacy tools.','https://example.com','security@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Tiny Workspace','Minimal tools for everyday digital work.','https://example.com','team@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Utility Bench','Small browser utilities for everyday organization.','https://example.com','support@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Open Page Studio','Reading and learning tools for the open web.','https://example.com','contact@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Orbit Social Tools','Small utilities for cleaner social browsing workflows.','https://example.com','social@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Cartwise Studio','Browser tools designed to simplify online shopping research.','https://example.com','shop@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.developers (name,description,website,email) values ('Night Screen Labs','Small browser enhancements for comfortable media viewing.','https://example.com','media@example.com') on conflict (name) do update set description=excluded.description, website=excluded.website, email=excluded.email;

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'focus-flow','Focus Flow','Block distractions and organize focused browsing sessions.','Focus Flow is a lightweight productivity extension designed to make focused browser sessions easier to manage. It keeps distracting websites out of the way while giving you a simple workspace for setting a goal and staying on task.

The interface is intentionally minimal, so you can start a focus session quickly without adding more clutter to your browser. Your demo preferences are stored locally in the browser for a fast frontend-only experience.','2.4.1',c.id,d.id,4.9,12840,true,'Editor’s pick',array['Create timed focus sessions','Temporarily block distracting websites','Save lightweight focus preferences','View simple session progress','Clean interface with no unnecessary clutter']::text[],array['focus','pomodoro','block distractions','productivity','timer','deep work']::text[],'Focus Flow Chrome Extension','Block distractions and organize focused browsing sessions.',array['focus','pomodoro','block distractions','productivity','timer','deep work']::text[],true,'2026-08-12T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Productivity' and d.name='Northstar Labs'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='focus-flow') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/focus-flow.svg','focus-flow.svg','image/svg+xml',0 from public.extensions where slug='focus-flow';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='focus-flow';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='focus-flow';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='focus-flow';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'dev-inspector','Dev Inspector','Quickly inspect layouts, spacing and front-end details.','Dev Inspector provides a compact toolkit for reviewing common front-end layout details directly in the browser.

Use it as a convenient visual companion while checking spacing, sizing and page structure during development.','1.8.0',c.id,d.id,4.8,9650,true,'Top rated',array['Inspect common layout values','Review spacing quickly','Highlight page regions','Developer-friendly compact UI']::text[],array['developer','inspect','css','layout','spacing','frontend','web development']::text[],'Dev Inspector Chrome Extension','Quickly inspect layouts, spacing and front-end details.',array['developer','inspect','css','layout','spacing','frontend','web development']::text[],true,'2026-08-10T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Developer Tools' and d.name='Pixel Forge'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='dev-inspector') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/dev-inspector.svg','dev-inspector.svg','image/svg+xml',0 from public.extensions where slug='dev-inspector';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='dev-inspector';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='dev-inspector';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='dev-inspector';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'safe-browse','Safe Browse','Helpful privacy indicators for safer everyday browsing.','Safe Browse surfaces simple privacy and browsing-safety cues in an easy-to-read format.

It is designed as an informational browsing companion and keeps the interface unobtrusive.','3.1.2',c.id,d.id,4.7,18420,true,'Recommended',array['Simple privacy indicators','Clear browsing notices','Lightweight interface','Easy-to-understand status cues']::text[],array['security','privacy','safe browsing','protection','website safety']::text[],'Safe Browse Chrome Extension','Helpful privacy indicators for safer everyday browsing.',array['security','privacy','safe browsing','protection','website safety']::text[],true,'2026-08-08T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Security' and d.name='ClearPath Software'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='safe-browse') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/safe-browse.svg','safe-browse.svg','image/svg+xml',0 from public.extensions where slug='safe-browse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='safe-browse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='safe-browse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='safe-browse';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'quick-notes','Quick Notes','Save short notes without leaving the current tab.','Quick Notes gives you a small, focused note area inside the browser so you can capture ideas without changing context.

It is ideal for short reminders, snippets and temporary research notes.','1.5.3',c.id,d.id,4.6,7310,false,null,array['Fast in-browser notes','Minimal editor','Local demo storage','Simple keyboard-friendly workflow']::text[],array['notes','memo','productivity','writing','snippets','reminder']::text[],'Quick Notes Chrome Extension','Save short notes without leaving the current tab.',array['notes','memo','productivity','writing','snippets','reminder']::text[],true,'2026-08-07T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Productivity' and d.name='Tiny Workspace'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='quick-notes') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/quick-notes.svg','quick-notes.svg','image/svg+xml',0 from public.extensions where slug='quick-notes';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='quick-notes';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='quick-notes';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='quick-notes';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'tab-tidy','Tab Tidy','Group and clean up busy browser sessions with ease.','Tab Tidy helps organize crowded browsing sessions into a cleaner, easier-to-scan workspace.

Use quick grouping actions to reduce tab overload and return to the pages that matter.','2.0.4',c.id,d.id,4.5,6215,false,null,array['Group related tabs','Quick cleanup actions','Compact tab overview','Simple session organization']::text[],array['tabs','tab manager','organize','cleanup','utilities','productivity']::text[],'Tab Tidy Chrome Extension','Group and clean up busy browser sessions with ease.',array['tabs','tab manager','organize','cleanup','utilities','productivity']::text[],true,'2026-08-06T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Utilities' and d.name='Utility Bench'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='tab-tidy') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/tab-tidy.svg','tab-tidy.svg','image/svg+xml',0 from public.extensions where slug='tab-tidy';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='tab-tidy';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='tab-tidy';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='tab-tidy';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'read-better','Read Better','Turn cluttered pages into a comfortable reading view.','Read Better provides a calmer reading layout for long-form web content.

The demo focuses on typography, spacing and a distraction-reduced presentation.','1.9.1',c.id,d.id,4.8,11250,false,null,array['Comfortable reading layout','Reduced visual clutter','Readable typography','Quick reading-mode toggle']::text[],array['reader','reading mode','education','accessibility','focus','articles']::text[],'Read Better Chrome Extension','Turn cluttered pages into a comfortable reading view.',array['reader','reading mode','education','accessibility','focus','articles']::text[],true,'2026-08-05T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Education' and d.name='Open Page Studio'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='read-better') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/read-better.svg','read-better.svg','image/svg+xml',0 from public.extensions where slug='read-better';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='read-better';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='read-better';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='read-better';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'color-capture','Color Capture','Pick, copy and organize colors from any webpage.','Color Capture gives designers and developers a quick way to collect colors while browsing.

Captured values can be copied into your design or development workflow with minimal interruption.','3.2.0',c.id,d.id,4.7,14390,false,null,array['Pick colors from webpages','Copy common color values','Save a small color collection','Fast design-oriented workflow']::text[],array['color picker','hex','rgb','design','developer','eyedropper']::text[],'Color Capture Chrome Extension','Pick, copy and organize colors from any webpage.',array['color picker','hex','rgb','design','developer','eyedropper']::text[],true,'2026-08-04T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Developer Tools' and d.name='Pixel Forge'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='color-capture') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/color-capture.svg','color-capture.svg','image/svg+xml',0 from public.extensions where slug='color-capture';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='color-capture';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='color-capture';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='color-capture';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'smart-screenshot','Smart Screenshot','Capture visible areas or full webpages quickly.','Smart Screenshot provides a streamlined capture interface for common webpage screenshot tasks.

It keeps the workflow focused so users can choose a capture mode and continue quickly.','2.7.5',c.id,d.id,4.6,15780,false,null,array['Capture visible page area','Full-page capture interface','Simple preview workflow','Lightweight controls']::text[],array['screenshot','capture','full page','screen capture','utilities']::text[],'Smart Screenshot Chrome Extension','Capture visible areas or full webpages quickly.',array['screenshot','capture','full page','screen capture','utilities']::text[],true,'2026-08-03T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Utilities' and d.name='Utility Bench'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='smart-screenshot') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/smart-screenshot.svg','smart-screenshot.svg','image/svg+xml',0 from public.extensions where slug='smart-screenshot';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='smart-screenshot';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='smart-screenshot';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='smart-screenshot';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'link-keeper','Link Keeper','Organize useful links into lightweight collections.','Link Keeper provides a simple place to collect useful pages while researching, studying or planning.

Collections are intentionally lightweight and easy to scan.','1.4.8',c.id,d.id,4.5,5840,false,null,array['Save useful links','Create lightweight collections','Quick access from the browser','Minimal organization tools']::text[],array['bookmarks','links','collections','save pages','research','productivity']::text[],'Link Keeper Chrome Extension','Organize useful links into lightweight collections.',array['bookmarks','links','collections','save pages','research','productivity']::text[],true,'2026-08-01T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Productivity' and d.name='Tiny Workspace'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='link-keeper') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/link-keeper.svg','link-keeper.svg','image/svg+xml',0 from public.extensions where slug='link-keeper';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='link-keeper';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='link-keeper';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='link-keeper';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'social-stream','Social Stream','Organize social feeds and save posts for later review.','Social Stream helps keep busy social browsing sessions organized by giving you a simple place to save posts and group useful content.

The demo focuses on lightweight organization without changing how your favorite social platforms work.','1.3.0',c.id,d.id,4.4,4620,false,null,array['Save posts for later','Group useful social content','Quick access panel','Minimal interface']::text[],array['social media','feeds','posts','save posts','social','content']::text[],'Social Stream Chrome Extension','Organize social feeds and save posts for later review.',array['social media','feeds','posts','save posts','social','content']::text[],true,'2026-07-30T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Social Media' and d.name='Orbit Social Tools'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='social-stream') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/social-stream.svg','social-stream.svg','image/svg+xml',0 from public.extensions where slug='social-stream';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='social-stream';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='social-stream';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='social-stream';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'price-pulse','Price Pulse','Track product prices and keep shopping research organized.','Price Pulse is a simple shopping companion for keeping track of products you are researching online.

This frontend demo highlights saved items, price notes and quick-access shopping organization.','2.1.0',c.id,d.id,4.5,6890,false,null,array['Save products for later','Record price notes','Organize shopping research','Simple product watchlist']::text[],array['shopping','price tracker','products','deals','wishlist','compare prices']::text[],'Price Pulse Chrome Extension','Track product prices and keep shopping research organized.',array['shopping','price tracker','products','deals','wishlist','compare prices']::text[],true,'2026-07-28T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Shopping' and d.name='Cartwise Studio'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='price-pulse') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/price-pulse.svg','price-pulse.svg','image/svg+xml',0 from public.extensions where slug='price-pulse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='price-pulse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='price-pulse';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='price-pulse';

insert into public.extensions (slug,name,short_description,full_description,version,category_id,developer_id,rating,download_count,featured,badge,features,keywords,seo_title,seo_description,seo_keywords,published,updated_at)
select 'cinema-mode','Cinema Mode','Create a cleaner, distraction-reduced view for online video.','Cinema Mode provides a focused viewing layout for supported video pages by reducing surrounding visual clutter.

The demo is designed as a lightweight entertainment utility with simple viewing controls.','1.6.2',c.id,d.id,4.6,8240,false,null,array['Focused viewing layout','Dim surrounding page areas','Quick theater-style toggle','Lightweight controls']::text[],array['entertainment','video','cinema','watch','theater mode','streaming']::text[],'Cinema Mode Chrome Extension','Create a cleaner, distraction-reduced view for online video.',array['entertainment','video','cinema','watch','theater mode','streaming']::text[],true,'2026-07-26T12:00:00+00:00'::timestamptz
from public.categories c, public.developers d where c.name='Entertainment' and d.name='Night Screen Labs'
on conflict (slug) do update set name=excluded.name, short_description=excluded.short_description, full_description=excluded.full_description, version=excluded.version, category_id=excluded.category_id, developer_id=excluded.developer_id, rating=excluded.rating, download_count=excluded.download_count, featured=excluded.featured, badge=excluded.badge, features=excluded.features, keywords=excluded.keywords, seo_title=excluded.seo_title, seo_description=excluded.seo_description, seo_keywords=excluded.seo_keywords, published=true, updated_at=excluded.updated_at;

delete from public.extension_files where extension_id=(select id from public.extensions where slug='cinema-mode') and file_role in ('icon','screenshot') and external_url is not null;

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'icon','assets/icons/cinema-mode.svg','cinema-mode.svg','image/svg+xml',0 from public.extensions where slug='cinema-mode';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-dashboard.svg','focus-flow-dashboard.svg','image/svg+xml',0 from public.extensions where slug='cinema-mode';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-session.svg','focus-flow-session.svg','image/svg+xml',1 from public.extensions where slug='cinema-mode';

insert into public.extension_files (extension_id,file_role,external_url,original_name,mime_type,sort_order) select id,'screenshot','assets/images/focus-flow-insights.svg','focus-flow-insights.svg','image/svg+xml',2 from public.extensions where slug='cinema-mode';
