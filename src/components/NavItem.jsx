import { Link } from 'react-router-dom';

function NavItem({ label, active, to }) {
  const className = active ? "nav-item active" : "nav-item";

  if (to) {
    return (
      <Link className={className} to={to} aria-current={active ? "page" : undefined}>
        {label}
      </Link>
    );
  }

  return (
    <p className={className}>
      {label}
    </p>
  );
}

export default NavItem;