-- Install once as postgres in a dedicated Supabase project.
create schema lm;
revoke all on schema lm from public, anon, authenticated;
set search_path = lm, pg_catalog;
create table control(singleton boolean primary key default true check(singleton), admin uuid references auth.users(id), revision bigint not null default 0);
insert into control default values;
create table requests (id uuid primary key, created timestamptz not null default now());
create table settings (id text primary key, data jsonb not null);
create table events (id text primary key, name text not null, active boolean not null default false, starts date);
create table categories(id text primary key,name text not null unique);
create table products(id text primary key, name text not null check(length(trim(name))>0), description text not null, price int not null check(price between 1 and 1000000), image text not null, category text not null references categories, kind text not null check(kind in ('coupon','gift','pet','furniture','wear','card','avatar','background','box','toy')), season text references events, availability text not null check(availability in ('active','hidden','archived')), featured boolean not null, prize text references products deferrable initially deferred, check(kind<>'box' or (prize is not null and prize<>id)));
create table albums(id text primary key,name text not null, image text not null,target int not null check(target>0));
create table medals(id text primary key,name text not null, image text not null);
create table students(id uuid primary key default gen_random_uuid(),name text not null check(length(trim(name)) between 1 and 40), age int check(age between 1 and 99),avatar text not null, color text not null, started date, note text, pinned boolean not null default false, archived boolean not null default false, style jsonb not null default '{}',card text references products, favorite uuid, interior int not null default 0 check(interior between 0 and 8));
create table wallets(student uuid primary key references students on delete cascade, balance int not null default 0 check(balance>=0), savings int not null default 0 check(savings>=0), goal text references products, separate boolean not null default false, reached boolean not null default false);
create table wishes(student uuid references students on delete cascade, product text references products, list text check(list in ('wish','cart')),primary key(student,product,list));
create table stickers(id uuid primary key default gen_random_uuid(), student uuid not null references students on delete cascade, album text not null references albums, image text not null, amount int not null check(amount>0), created timestamptz not null default now());
create table purchases(id uuid primary key default gen_random_uuid(),student uuid not null references students on delete cascade, product text not null references products, reward text not null references products, name text not null, image text not null, kind text not null, price int not null check(price>=0), status text not null check(status in ('bought','pending','ready','used','given','cancelled')), created timestamptz not null default now(), unique(student,id));
create table inventory(id uuid primary key, student uuid not null,product text not null references products,foreign key(student,id) references purchases(student,id) on delete cascade);
create table pets(id uuid primary key references inventory on delete cascade, nickname text not null, accessories jsonb not null default '[]');
create table furniture(id uuid primary key references inventory on delete cascade);
create table room(id uuid primary key references inventory on delete cascade,x numeric not null check(x between 0 and 100),y numeric not null check(y between 0 and 100));
create table operations(id uuid primary key default gen_random_uuid(), student uuid not null references students on delete cascade, seq bigint not null, created timestamptz not null default now(), kind text not null check(kind in ('credit','bonus','buy','gift','refund','saving','adjust')), title text not null, delta int not null, prior int not null check(prior>=0), balance int not null check(balance>=0 and balance::bigint=prior::bigint+delta), comment text, purchase uuid, foreign key(student,purchase) references purchases(student,id) on delete cascade, unique(purchase,kind),unique(student,seq));
create index stickers_owner on stickers(student,album);
create index purchase_history on purchases(student,created desc);
create index inventory_owner on inventory(student,product);
create index operation_history on operations(created desc);
create table awards(student uuid references students on delete cascade,medal text references medals,created timestamptz not null default now(),primary key(student,medal));
create table diary(id uuid primary key default gen_random_uuid(),student uuid not null references students on delete cascade,body text not null, created timestamptz not null default now());

do $$declare t text; begin
for t in select tablename from pg_tables where schemaname='lm' loop
execute format('alter table lm.%I enable row level security',t);
end loop; end$$;
revoke all on all tables in schema lm from public,anon,authenticated;

create function lm.names() returns text[] language sql immutable as $$
 select array['settings','events','categories','products','albums','medals','students','wallets','wishes','stickers','purchases','inventory','pets','furniture','room','operations','awards','diary']
$$;
create function lm.snapshot() returns jsonb language plpgsql set search_path=pg_catalog,lm as $$
declare t text; rows jsonb; result jsonb;
begin
 result:=jsonb_build_object('version',1,'revision',(select revision from control));
 foreach t in array lm.names() loop
 execute format('select coalesce(jsonb_agg(r),''[]'') from lm.%I r',t) into rows;
 result:=result||jsonb_build_object(t,rows);
 end loop;
 return result;
end$$;
-- Обновление «Наклейки и логокоины». Для ранее установленной схемы запускать отсюда до конца файла.
begin;
set search_path = lm, pg_catalog;
alter table lm.stickers drop constraint if exists stickers_amount_check;
alter table lm.stickers add constraint stickers_amount_check check (amount<>0);

-- ЛогоДом. Нулевая комната сохраняет исходную сцену ученика.
alter table lm.students add column if not exists house_name text check (length(trim(house_name)) between 1 and 32);
alter table lm.students add column if not exists house_style smallint check (house_style between 0 and 2);
alter table lm.students drop constraint if exists house_complete;
alter table lm.students add constraint house_complete check ((house_name is null)=(house_style is null));
alter table lm.room add column if not exists zone smallint not null default 0 check (zone between 0 and 4);
-- Размер принадлежит экземпляру вещи, даже когда она убрана из комнаты.
alter table lm.inventory add column if not exists scale_pct smallint not null default 100 check (scale_pct between 50 and 160);

create or replace function lm.update_legacy_catalog() returns void language plpgsql set search_path=pg_catalog,lm as $$
begin
 insert into products(id,name,description,price,image,category,kind,availability,featured)
 select 'pet12','Лошадь','Новый друг для твоего домика',25,'pets16','cat1','pet','active',true
 where exists(select from categories where id='cat1')
 on conflict(id) do nothing;
 update products set availability='hidden' where id in ('choice1','choice2','choice3','choice4','choice5','choice6') and kind='coupon' and availability='active';
 update products set name='Морская',image='pets15' where id='card2' and name='Космическая';
 update products set name='Пейзаж',image='stuff8',description='Неделя творчества' where id='season5' and name='Ракета';
 update events set name='Неделя творчества' where id='event5' and name='Космическая неделя';
 update products set image='extra11' where id='coupon4' and image='extra8';
 update medals set image='extra11' where id='adventure' and image='extra8';
 update medals set image='tiles9' where id='album' and image='tiles3';
 -- Однократное обновление витрины. Купленные билеты, цены чеков и товары с пользовательскими названиями остаются прежними.
 if exists(select from products) and not exists(select from categories where id='cat10') then
   insert into categories values('cat10',case when exists(select from categories where name='Игры на занятии') then 'Игры на занятии · ЛогоМаркет' else 'Игры на занятии' end);
   update products p set availability='archived' from (values
   ('coupon0','Суперподсказка'),
   ('coupon2','Золотой билет'),
   ('coupon3','Повелитель игр'),
   ('coupon4','Тайное приключение'),
   ('coupon5','Игровые 5 минут'),
   ('coupon7','Выбираю всё'),
   ('gift8','Набор игровых карточек по интересам')
   ) as retired(id,name) where p.id=retired.id and p.name=retired.name;
   insert into products(id,name,description,price,image,category,kind,availability,featured)
   select t.id,t.name,t.description,t.price,t.image,t.category,t.kind,'active',t.featured from (values
   ('coupon1','Я выбираю','Выбери одну игру на занятии — «Крестики-нолики», «Мемори» или «Что пропало?».',15,'reward14','cat0','coupon',true,'Сам себе режиссёр'),
   ('coupon6','Сегодня я логопед','Поменяемся ролями. Ты даёшь мне задание и проверяешь, как я справилась.',20,'reward15','cat0','coupon',false,'Сегодня я логопед'),
   ('topic','Моя любимая тема','Выбери тему следующего занятия. Например, динозавры, море или спорт.',25,'reward16','cat0','coupon',false,null),
   ('coupon8','Занятие моей мечты','Выбери тему, персонажей и игры следующего занятия.',50,'reward17','cat0','coupon',false,'Занятие моей мечты'),
   ('game-cross','Крестики-нолики','Сыграй против логопеда. Собери три знака в ряд.',15,'reward0','cat10','coupon',false,null),
   ('game-memory','Мемори','Переворачивай карточки и найди все пары.',15,'reward1','cat10','coupon',true,null),
   ('game-who','Угадай, кто я','Задавай вопросы и угадай, кого загадал логопед.',20,'reward2','cat10','coupon',false,null),
   ('game-missing','Что пропало?','Запомни картинки и угадай, что исчезло.',15,'reward3','cat10','coupon',false,null),
   ('game-ships','Морской бой','Выбирайте клетки по очереди. Кто первым найдёт три корабля?',30,'reward4','cat10','coupon',false,null),
   ('game-detail','Угадай по фрагменту','Узнай предмет или персонажа по маленькой детали.',20,'reward5','cat10','coupon',false,null),
   ('game-facts','Правда или ложь','Проверь, каким удивительным фактам можно верить.',20,'reward6','cat10','coupon',false,null),
   ('game-draw','Нарисуй и угадай','Рисуйте по очереди и угадывайте рисунки друг друга.',25,'reward7','cat10','coupon',false,null),
   ('game-room','Тайная комната','Найди спрятанные вещи и разгадай загадки.',35,'reward8','cat10','coupon',true,null),
   ('game-wheel','Колесо испытаний','Крути колесо и выполняй весёлые задания.',25,'reward9','cat10','coupon',false,null),
   ('game-quiz','Викторина по интересам','Выбери любимую тему и ответь на вопросы.',40,'reward10','cat10','coupon',false,null),
   ('game-maze','Побег из лабиринта','Проложи путь к выходу из зелёного лабиринта.',35,'reward11','cat10','coupon',false,null),
   ('game-duel','Битва с логопедом','Сыграйте на внимательность. Кто заметит больше отличий?',30,'reward12','cat10','coupon',false,null),
   ('game-quest','Секретный квест','Пройди историю с загадками и отыщи сокровище.',50,'reward13','cat10','coupon',false,null),
   ('gift0','Именная раскраска','Раскраска с твоим именем и любимыми героями.',25,'reward18','cat5','gift',false,'Именная раскраска'),
   ('gift3','Персональная открытка','Открытка с иллюстрацией и пожеланием для тебя.',30,'reward19','cat6','gift',false,'Именная открытка'),
   ('gift1','Обои для телефона или планшета','Выбери сюжет и цвета для своего экрана.',35,'reward20','cat5','gift',false,'Персональные обои для телефона или планшета'),
   ('gift2','Собственный набор наклеек','Придумай тему и получи свой лист наклеек для печати.',40,'reward21','cat5','gift',false,'Набор наклеек для печати'),
   ('gift4','Персональный постер','Плакат для твоей комнаты на любимую тему.',50,'reward22','cat6','gift',false,'Персональный постер'),
   ('gift5','Персонаж по описанию ребёнка','Опиши героя, а я превращу его в иллюстрацию.',50,'reward23','cat6','gift',false,'Цифровой персонаж по твоему описанию'),
   ('gift6','Персональный комикс','Твоё приключение в картинках и диалогах.',75,'reward24','cat6','gift',false,'Персональный комикс'),
   ('gift7','Сказка про ученика','Ты в главной роли. Выбери, где начнётся твоя история.',80,'reward25','cat6','gift',false,'Сказка с тобой в главной роли'),
   ('board','Персональная настольная игра для печати','Игровое поле и правила на твою любимую тему.',100,'reward26','cat6','gift',false,null),
   ('gift9','Индивидуальная интерактивная игра','Я создам для тебя отдельную игру с твоими героями.',150,'reward27','cat6','gift',false,'Игра специально для тебя'),
   ('gift10','Настоящий подарок от логопеда','Заранее договоримся о подарке с родителями.',200,'reward28','cat7','gift',false,'Настоящий подарок от логопеда')
   ) as t(id,name,description,price,image,category,kind,featured,old_name)
   where not exists(select from products prev where prev.id=t.id and (prev.name is distinct from t.old_name or prev.kind<>t.kind))
   on conflict(id) do update set name=excluded.name,description=excluded.description,price=excluded.price,
     image=case when products.image like 'data:%' then products.image else excluded.image end,category=excluded.category;
   update wallets w set reached=(case when w.separate then w.savings else w.balance end)>=p.price
   from products p where p.id=w.goal;
 end if;
end$$;
select lm.update_legacy_catalog();
update control set revision=revision+1 where revision>0;
create or replace function lm.restore(doc jsonb) returns void language plpgsql set search_path=pg_catalog,lm as $$
declare t text;
begin
 if doc->>'version' is distinct from '1' then raise exception 'Неизвестный формат копии'; end if;
 if jsonb_typeof(doc->'room')='array' then
   doc:=jsonb_set(doc,'{room}',coalesce((select jsonb_agg('{"zone":0}'::jsonb||r) from jsonb_array_elements(doc->'room') r),'[]'::jsonb));
 end if;
 if jsonb_typeof(doc->'inventory')='array' then
   doc:=jsonb_set(doc,'{inventory}',coalesce((select jsonb_agg('{"scale_pct":100}'::jsonb||r) from jsonb_array_elements(doc->'inventory') r),'[]'::jsonb));
 end if;
 delete from students; delete from products; delete from categories; delete from albums; delete from medals; delete from settings; delete from events;
 foreach t in array lm.names() loop
 if jsonb_typeof(doc->t) is distinct from 'array' then raise exception 'Повреждён раздел %',t; end if;
 execute format('insert into lm.%I select * from jsonb_populate_recordset(null::lm.%I,$1)',t,t) using doc->t;
 end loop;
 perform lm.update_legacy_catalog();
 if exists(select from stickers group by student having sum(amount)<0) or not exists(select from albums where id='base') or not exists(select from settings where id='rules' and jsonb_typeof(data->'reasons')='array' and jsonb_array_length(data->'reasons')>0 and jsonb_typeof(data->'quick')='array' and jsonb_array_length(data->'quick')>0)
 or exists(select from settings cross join lateral jsonb_array_elements(data->'reasons') val where jsonb_typeof(val)<>'string')
 or exists(select from settings cross join lateral jsonb_array_elements(data->'quick') val where jsonb_typeof(val)<>'number' or val::int<1)
 or exists(select from students where jsonb_typeof(style)<>'object')
 or exists(select from pets where jsonb_typeof(accessories)<>'array')
 or exists(select from students s where favorite is not null and not exists(select from pets p join inventory i using(id) where i.student=s.id and p.id=s.favorite))
 or exists(select from products a join products b on a.prize=b.id where a.kind<>'box' or b.kind='box')
 or exists(select from purchases p where (status='bought')<>(exists(select from inventory where id=p.id)) or (status='bought' and kind='pet')<>(exists(select from pets where id=p.id)))
 or exists(select from operations where (kind in ('buy','gift','refund'))<>(purchase is not null))
 or exists(select from students s left join wallets w on w.student=s.id where w.student is null)
 or exists(select from (select prior,lag(balance,1,0) over(partition by student order by seq) as expected from operations) o where prior<>expected)
 or exists(select from wallets w where balance<>coalesce((select sum(delta) from operations where student=w.student),0) or savings<>coalesce((select -sum(delta) from operations where student=w.student and kind='saving'),0))
 or exists(select from purchases p where not exists(select from operations where purchase=p.id and kind in ('buy','gift') and delta=-p.price) or (status='cancelled')<>(exists(select from operations where purchase=p.id and kind='refund' and delta=p.price)))
 or exists(select from inventory i join purchases p using(id) where p.status='cancelled' or i.product<>p.reward)
 or exists(select from room r join inventory i using(id) join students s on s.id=i.student where r.zone>0 and s.house_style is null)
 then raise exception 'Копия не прошла проверку целостности'; end if;
end$$;

create or replace function lm.post(s uuid,k text,why text,n int,c text default null,p uuid default null) returns void language plpgsql set search_path=pg_catalog,lm as $$
declare b int;
begin
 update wallets set balance=balance+n where student=s and balance::bigint+n>=0 returning balance into b;
 if not found then raise exception 'Проверьте доступный баланс'; end if;
 insert into operations(student,seq,kind,title,delta,prior,balance,comment,purchase)
 values(s,coalesce((select max(seq) from operations where student=s),0)+1,k,why,n,b-n,b,c,p);
end$$;

create or replace function lm.buy(s uuid,item text,free boolean) returns void language plpgsql set search_path=pg_catalog,lm as $$
declare a products; r products; p uuid; cost int; label text;
begin
 select * into strict a from products where id=item and availability='active' and (season is null or exists(select from events where id=season and active));
 select * into strict r from products where id=coalesce(a.prize,a.id) and kind<>'box';
 cost:=case when free then 0 else a.price end;
 label:=case when a.kind='box' then a.name||' · '||r.name else a.name end;
 insert into purchases(student,product,reward,name,image,kind,price,status)
 values(s,item,r.id,label,r.image,r.kind,cost,case r.kind when 'coupon' then 'ready' when 'gift' then 'pending' else 'bought' end) returning id into p;
 perform lm.post(s,case when free then 'gift' else 'buy' end,label,-cost,null,p);
 if r.kind not in ('gift','coupon') then
 insert into inventory(id,student,product) values(p,s,r.id);
 if r.kind='pet' then
 insert into pets(id,nickname) values(p,r.name);
 update students set favorite=coalesce(favorite,p) where id=s;
 elsif r.kind in ('furniture','toy') then insert into furniture values(p); end if;
 end if;
 delete from wishes where student=s and product=item;
 update wallets set goal=null,reached=false where student=s and goal=item;
end$$;
create or replace function lm.progress(s uuid) returns void language plpgsql set search_path=pg_catalog,lm as $$
declare total bigint; done boolean; w wallets;
begin
 select coalesce(sum(amount),0) into total from stickers where student=s;
 select * into w from wallets where student=s;
 if w.goal is not null then
 select (case when w.separate then w.savings else w.balance end)>=price into done from products where id=w.goal;
 if done and not w.reached then insert into diary(student,body) values(s,'Исполнилась мечта · '||(select name from products where id=w.goal)); end if;
 update wallets set reached=done where student=s;
 end if;
 insert into awards(student,medal)
 select s,id from medals where
 (id='first' and total>=1) or (id='ten' and total>=10) or (id='hundred' and total>=100)
 or (id='album' and total>=30)
 or (id='buy' and exists(select from purchases where student=s and price>0))
 or (id='pet' and exists(select from purchases where student=s and kind='pet'))
 or (id='home' and exists(select from room join inventory using(id) where student=s))
 or (id='dream' and done)
 on conflict do nothing;
end$$;

create or replace function public.market(cmd jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,lm as $$
declare
 op text:=cmd->>'op'; s uuid:=(cmd->>'student')::uuid; key text:=cmd->>'id';
 n int:=(cmd->>'amount')::int; f jsonb:=cmd->'data'; k text:=cmd->>'kind';
 memo text:=cmd->>'comment'; title text:=cmd->>'title'; rev bigint; b int;
 p purchases; item text; a text; uid uuid; st students;
begin
 if auth.uid() is null or auth.uid() is distinct from (select admin from control) or auth.jwt()->>'aal' is distinct from 'aal2'
 then raise exception 'Необходим вход администратора с подтверждением'; end if;
 if op='read' then
 perform 1 from control for share;
 return lm.snapshot();
 end if;
 select revision into rev from control for update;
 if exists(select from requests where id=(cmd->>'request')::uuid) then return lm.snapshot(); end if;
 if rev is distinct from (cmd->>'revision')::bigint then raise exception 'Данные изменились. Обновите страницу и проверьте операцию'; end if;
 insert into requests(id) values((cmd->>'request')::uuid);
 if s is not null then
 select * into strict st from students where id=s;
 if st.archived and op not in ('archive','delete','student','pin','deliver') then raise exception 'Сначала восстановите профиль из архива'; end if;
 end if;
 case op
 when 'migrate' then
 if rev<>1 or exists(select from students) then raise exception 'Перенос возможен только в новую пустую базу'; end if;
 perform lm.restore(f);
 if not exists(select from students) then raise exception 'Выберите учеников для переноса'; end if;
 when 'seed','restore' then
 if op='seed' and rev<>0 then raise exception 'База уже настроена'; end if;
 perform lm.restore(f);
 when 'student' then
 if s is null then
 insert into students(name,age,avatar,color,started,note,style) values(trim(f->>'name'),nullif(f->>'age','')::int,f->>'avatar',f->>'color',nullif(f->>'started','')::date,f->>'note',jsonb_build_object('theme',coalesce(f->>'theme','auto'))) returning id into s;
 insert into wallets(student) values(s);
 if n<0 or (f->>'stickers')::int<0 then raise exception 'Укажите неотрицательные значения'; end if;
 if n>0 then perform lm.post(s,'adjust','Начальный баланс',n); end if;
 if (f->>'stickers')::int>0 then insert into stickers(student,album,image,amount) values(s,'base','tiles9',(f->>'stickers')::int); end if;
 else
 update students set name=trim(f->>'name'),age=nullif(f->>'age','')::int,avatar=f->>'avatar',color=f->>'color',started=nullif(f->>'started','')::date,note=f->>'note',style=style||jsonb_build_object('theme',coalesce(f->>'theme',style->>'theme','auto')) where id=s;
 end if;
 when 'pin' then update students set pinned=not pinned where id=s;
 when 'archive' then update students set archived=not archived where id=s;
 when 'delete' then delete from students where id=s; s:=null;
 when 'sticker','import','setStickers' then
 if n is null or n<0 or (n=0 and op<>'setStickers') then raise exception 'Проверьте количество наклеек'; end if;
 if op='setStickers' then
   select n-coalesce(sum(amount),0) into n from stickers where student=s;
 end if;
 if n<>0 then insert into stickers(student,album,image,amount) values(s,'base','tiles9',n); end if;
 when 'credit','bonus','adjust','save','take','wheel' then
 if n is null or n<0 or (op<>'adjust' and n=0) then raise exception 'Проверьте сумму'; end if;
 if op='adjust' then
 select balance into b from wallets where student=s;
 perform lm.post(s,'adjust','Корректировка баланса',n-b,memo);
 elsif op in ('save','take') then
 if op='save' then n:=-n; end if;
 update wallets set savings=savings-n where student=s;
 perform lm.post(s,'saving',case when n>0 then 'Из копилки' else 'В копилку' end,n,memo);
 elsif op='wheel' then
 if n>5 or not exists(select from events where id='wheel' and active) then raise exception 'Колесо отключено'; end if;
 perform lm.post(s,'bonus','Колесо подарков',n);
 else perform lm.post(s,op,title,n,memo); end if;
 when 'buy','gift' then
 if jsonb_array_length(f) is null or jsonb_array_length(f)=0 or jsonb_array_length(f)<>(select count(distinct value) from jsonb_array_elements_text(f)) then raise exception 'Проверьте корзину'; end if;
 for item in select jsonb_array_elements_text(f) loop perform lm.buy(s,item,op='gift'); end loop;
 when 'refund','use','deliver' then
 select * into strict p from purchases where id=key::uuid and student=s;
 if op='refund' and p.status in ('ready','bought','pending') then
 update purchases set status='cancelled' where id=p.id;
 delete from inventory where id=p.id;
 update students set favorite=case when favorite=p.id then null else favorite end,
 card=case when card=p.reward and not exists(select from inventory where student=s and product=p.reward) then null else card end where id=s;
 perform lm.post(s,'refund','Возврат · '||p.name,p.price,memo,p.id);
 elsif op='use' and p.status='ready' then update purchases set status='used' where id=p.id;
 elsif op='deliver' and p.status='pending' then update purchases set status='given' where id=p.id;
 else raise exception 'Награда уже обработана'; end if;
 when 'wish','cart' then
 delete from wishes where student=s and product=key and list=op;
 if not found then insert into wishes values(s,key,op); end if;
 when 'goal' then
 update wallets set goal=key,separate=coalesce((cmd->>'separate')::boolean,false),reached=(goal is not distinct from key and separate=coalesce((cmd->>'separate')::boolean,false) and reached) where student=s;
 if key is not null then insert into wishes values(s,key,'wish') on conflict do nothing; end if;
 when 'product' then
 if exists(select from products where id=f->>'id' and kind<>f->>'kind') then raise exception 'Создайте новый товар с нужным типом'; end if;
 if f->>'kind'='box' and not exists(select from products where id=f->>'prize' and kind<>'box') then raise exception 'Укажите подарок'; end if;
 insert into products select * from jsonb_populate_record(null::products,f)
 on conflict(id) do update set name=excluded.name,description=excluded.description,price=excluded.price,image=excluded.image,category=excluded.category,season=excluded.season,availability=excluded.availability,featured=excluded.featured,prize=excluded.prize;
 for uid in select id from students loop perform lm.progress(uid); end loop;
 when 'category' then insert into categories values(key,title);
 when 'event' then insert into events select * from jsonb_populate_record(null::events,f)
 on conflict(id) do update set active=excluded.active, starts=excluded.starts;
 when 'medal' then insert into medals values(key,title,cmd->>'image');
 when 'award' then insert into awards(student,medal) values(s,key);
 when 'diary' then insert into diary(student,body) values(s,title);
 when 'rules' then
 if coalesce(jsonb_array_length(f->'reasons'),0)<1 or coalesce(jsonb_array_length(f->'quick'),0)<1 then raise exception 'Заполните правила'; end if;
 update settings set data=f where id='rules';
 when 'card' then
 if key is not null and not exists(select from inventory i join products t on i.product=t.id where student=s and t.id=key and t.kind='card') then raise exception 'Выберите купленную карту'; end if;
 update students set card=key where id=s;
 when 'avatar' then update students set style=f,avatar=cmd->>'image',color=cmd->>'color' where id=s;
 when 'interior' then update students set interior=n where id=s;
 when 'house' then
 if s is null or title is null or length(trim(title)) not between 1 and 32 or n is null or n not between 0 and 2 then
   raise exception 'Выберите стиль и укажите название дома';
 end if;
 update students set house_name=trim(title),house_style=n where id=s;
 when 'pet','favorite','place','remove','resize' then
 if not exists(select from inventory where student=s and id=key::uuid) then raise exception 'Объект не найден'; end if;
 if op='pet' then update pets set nickname=title,accessories=f where id=key::uuid;
 elsif op='favorite' then update students set favorite=key::uuid where id=s and exists(select from pets where id=key::uuid);
 elsif op='remove' then delete from room where id=key::uuid;
 else
   if not exists(select from pets where id=key::uuid) and not exists(select from furniture where id=key::uuid) then raise exception 'Выберите питомца, мебель или игрушку'; end if;
   if op='resize' then
     if n is null or n not between 50 and 160 then raise exception 'Выберите размер от 50 до 160 процентов'; end if;
     update inventory set scale_pct=n where id=key::uuid and student=s;
   else
     if (f->>'zone')::int>0 and st.house_style is null then raise exception 'Сначала создайте дом'; end if;
     insert into room(id,x,y,zone) values(key::uuid,(f->>'x')::numeric,(f->>'y')::numeric,coalesce((f->>'zone')::int,0))
     on conflict(id) do update set x=excluded.x,y=excluded.y,zone=excluded.zone;
   end if;
 end if;
 else raise exception 'Неизвестная операция';
 end case;
 if s is not null then perform lm.progress(s); end if;
 update control set revision=revision+1;
 return lm.snapshot();
end$$;
revoke all on function public.market(jsonb) from public,anon;
grant execute on function public.market(jsonb) to authenticated;
revoke all on all functions in schema lm from public,anon,authenticated;
reset search_path;
commit;
