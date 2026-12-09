interface LogoProps {
  small?: boolean;
}

export function Logo({ small = false }: LogoProps) {
  return (
    <span className={small ? "tf-logo tf-logo-small" : "tf-logo"}>
      typeform
    </span>
  );
}
