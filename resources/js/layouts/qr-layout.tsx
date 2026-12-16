import type { ReactNode } from "react"

import { Link } from "@inertiajs/react"
import * as stylex from "@stylexjs/stylex"
import {
  CircleUserRoundIcon,
  LinkIcon,
  QrCodeIcon,
  ScanLineIcon,
} from "lucide-react"

import { BrandLogo } from "@/components/brand-logo"
import { Box } from "@/components/ui/box"
import { tokens } from "@/styles/tokens.stylex"
import { AnalyticsConsent } from "@/welcome/analytics-consent"

const tools = [
  { id: "create", href: "/", label: "Create", icon: QrCodeIcon },
  { id: "scan", href: "/scan", label: "Scan", icon: ScanLineIcon },
  {
    id: "dashboard",
    href: "/dashboard",
    label: "Dynamic codes",
    icon: LinkIcon,
  },
] as const

interface Props {
  active: (typeof tools)[number]["id"]
  authEnabled: boolean
  children: ReactNode
}

export function QrLayout({ active, authEnabled, children }: Props) {
  return (
    <>
      <Box render={<header {...stylex.props(styles.header)} />}>
        <Box render={<div {...stylex.props(styles.width, styles.bar)} />}>
          <Link href="/" {...stylex.props(styles.brand)}>
            <BrandLogo />
            Yopem QR
          </Link>
          <Box
            render={<nav aria-label="QR tools" {...stylex.props(styles.nav)} />}
          >
            {tools.map(({ id, href, label, icon: Icon }) => (
              <Link
                key={id}
                href={href}
                aria-current={active === id ? "page" : undefined}
                {...stylex.props(styles.link, active === id && styles.current)}
              >
                <Icon aria-hidden size={17} {...stylex.props(styles.icon)} />
                {label}
              </Link>
            ))}
          </Box>
          {authEnabled && (
            <Link
              href="/account"
              {...stylex.props(styles.link, styles.account)}
            >
              <CircleUserRoundIcon aria-hidden size={18} />
              Account
            </Link>
          )}
        </Box>
      </Box>
      <Box render={<main {...stylex.props(styles.width, styles.main)} />}>
        {children}
        <AnalyticsConsent />
      </Box>
    </>
  )
}

const styles = stylex.create({
  width: {
    maxInlineSize: "67.5rem",
    marginInline: "auto",
    inlineSize: "calc(100% - 2rem)",
  },
  header: {
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: tokens["--border"],
  },
  bar: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: { default: "2rem", "@media (max-width: 46rem)": "0.5rem" },
    paddingBlock: "0.875rem",
  },
  brand: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
    color: tokens["--foreground"],
    fontSize: "1.125rem",
    fontWeight: 600,
    letterSpacing: "-0.04em",
    textDecorationLine: "none",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.25rem",
    order: { default: 0, "@media (max-width: 46rem)": 1 },
    flexBasis: { default: "auto", "@media (max-width: 46rem)": "100%" },
  },
  link: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0.45rem",
    minBlockSize: "2.5rem",
    paddingInline: {
      default: "0.875rem",
      "@media (max-width: 30rem)": "0.625rem",
    },
    fontSize: "0.875rem",
    fontWeight: 500,
    color: {
      default: tokens["--muted-foreground"],
      ":hover": tokens["--foreground"],
    },
    textDecorationLine: "none",
    borderRadius: tokens["--radius-sm"],
  },
  current: {
    backgroundColor: tokens["--accent"],
    color: tokens["--accent-foreground"],
  },
  account: { marginInlineStart: "auto" },
  icon: { display: { default: "block", "@media (max-width: 25rem)": "none" } },
  main: { paddingBlock: "clamp(1.75rem, 5vw, 3.5rem)" },
})
