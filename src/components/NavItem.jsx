function NavItem({ label, active }) {
  return (
    <p className={active ? "nav-item active" : "nav-item"}>
      {label}
    </p>
  );
}

export default NavItem;