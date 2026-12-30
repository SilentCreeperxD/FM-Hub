use fm_save_parser::*;
fn main() {
    let c = container::FmContainer::from_bytes(std::fs::read("/tmp/fm20/s.fm").unwrap()).unwrap();
    let db = c.read("game_db.dat").unwrap();
    let names = names::locate(&db);
    let clubs = clubs::locate_fm20(&db);
    let lay = layout::layout_for(20).unwrap();
    let v = version::detect(&c).unwrap();
    let lim = players::NameLimits { compact: true, latest_birth: v.current_date.clone(), ..Default::default() };
    let p = players::extract_players(&db, lay, names.as_ref(), clubs.as_ref(), &lim);
    for x in &p { println!("{}\t{}\t{}\t{}", x.db_offset, x.uid, x.name.clone().unwrap_or_default(), x.club_id.unwrap_or(0)); }
}
