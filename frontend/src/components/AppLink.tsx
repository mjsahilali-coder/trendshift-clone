import React from "react";
import { Link as RouterLink, type LinkProps } from "react-router-dom";

type AppLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  replace?: boolean;
  state?: unknown;
  prefetch?: unknown;
  scroll?: boolean;
} & Pick<LinkProps, "relative">;

const EXTERNAL_PATTERN = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

export function Link({
  href,
  replace,
  state,
  prefetch: _prefetch,
  scroll: _scroll,
  children,
  ...rest
}: AppLinkProps) {
  if (EXTERNAL_PATTERN.test(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <RouterLink to={href} replace={replace} state={state} {...rest}>
      {children}
    </RouterLink>
  );
}
