import { Form, Head } from "@inertiajs/react"
import * as stylex from "@stylexjs/stylex"
import { PlusIcon, QrCodeIcon } from "lucide-react"
import { useState } from "react"

import { QrPreview } from "@/components/qr-preview"
import { Badge } from "@/components/ui/badge"
import { Box } from "@/components/ui/box"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog"
import { Heading } from "@/components/ui/heading"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Text } from "@/components/ui/text"
import { useEventCallback } from "@/hooks/use-event-callback"
import { QrLayout } from "@/layouts/qr-layout"
import { tokens } from "@/styles/tokens.stylex"

interface Code {
  id: string
  name: string
  destination: string
  status: "active" | "draft" | "in_trash"
  scans: number
  url: string
}

interface Props {
  codes: Code[]
  authEnabled: boolean
}

export function Dashboard({ codes, authEnabled }: Props) {
  const [editing, setEditing] = useState<Code | "new" | null>(null)
  const [preview, setPreview] = useState<Code | null>(null)
  const [deleting, setDeleting] = useState<Code | null>(null)
  const startCode = useEventCallback(() => setEditing("new"))
  const closeEditor = useEventCallback(() => setEditing(null))
  const closeDelete = useEventCallback(() => setDeleting(null))

  const changePreview = useEventCallback((open: boolean) => {
    if (!open) setPreview(null)
  })

  const changeDelete = useEventCallback((open: boolean) => {
    if (!open) closeDelete()
  })

  const current = codes.filter((code) => code.status !== "in_trash")
  const trash = codes.filter((code) => code.status === "in_trash")

  return (
    <QrLayout active="dashboard" authEnabled={authEnabled}>
      <Head title="Dashboard">
        <meta name="robots" content="noindex" />
      </Head>
      <Box className={stylex.props(styles.page).className}>
        <Box
          render={<header />}
          className={stylex.props(styles.header).className}
        >
          <Box className={stylex.props(styles.headingGroup).className}>
            <Heading
              render={
                <h1 id="page-heading" tabIndex={-1}>
                  Your QR codes
                </h1>
              }
              className={stylex.props(styles.heading).className}
            />
            <Text className={stylex.props(styles.subtitle).className}>
              Manage your codes and see how often they are scanned.
            </Text>
          </Box>
          <Button onClick={startCode}>
            <PlusIcon size={16} aria-hidden="true" /> Create QR code
          </Button>
        </Box>

        <Box
          render={<section />}
          aria-labelledby="codes-heading"
          className={stylex.props(styles.section).className}
        >
          <Box className={stylex.props(styles.sectionHeader).className}>
            <Box>
              <Heading
                render={<h2 id="codes-heading">Saved codes</h2>}
                className={stylex.props(styles.sectionTitle).className}
              />
              <Text className={stylex.props(styles.caption).className}>
                Update a destination without changing its QR code.
              </Text>
            </Box>
            <Box
              render={<span />}
              className={stylex.props(styles.count).className}
            >
              {current.length} {current.length === 1 ? "code" : "codes"}
            </Box>
          </Box>
          {current.length === 0 ? (
            <Box className={stylex.props(styles.empty).className}>
              <Box className={stylex.props(styles.emptyIcon).className}>
                <QrCodeIcon size={22} aria-hidden="true" />
              </Box>
              <Heading
                render={
                  <h3 className={stylex.props(styles.emptyTitle).className}>
                    No saved codes yet
                  </h3>
                }
              />
              <Text className={stylex.props(styles.caption).className}>
                Create a code to keep its destination and scan count in one
                place.
              </Text>
              <Button variant="outline" onClick={startCode}>
                <PlusIcon size={16} aria-hidden="true" /> Create QR code
              </Button>
            </Box>
          ) : (
            <Box className={stylex.props(styles.list).className}>
              {current.map((code) => (
                <CodeRow
                  key={code.id}
                  code={code}
                  onEdit={setEditing}
                  onPreview={setPreview}
                  onDelete={setDeleting}
                />
              ))}
            </Box>
          )}
        </Box>
        {trash.length > 0 && (
          <Box
            render={<section />}
            aria-labelledby="trash-heading"
            className={stylex.props(styles.section).className}
          >
            <Box className={stylex.props(styles.sectionHeader).className}>
              <Box>
                <Heading
                  render={<h2 id="trash-heading">Trash</h2>}
                  className={stylex.props(styles.sectionTitle).className}
                />
                <Text className={stylex.props(styles.caption).className}>
                  Restore a code as a draft or permanently delete it.
                </Text>
              </Box>
              <Box
                render={<span />}
                className={stylex.props(styles.count).className}
              >
                {trash.length} {trash.length === 1 ? "code" : "codes"}
              </Box>
            </Box>
            <Box className={stylex.props(styles.list).className}>
              {trash.map((code) => (
                <CodeRow
                  key={code.id}
                  code={code}
                  onEdit={setEditing}
                  onPreview={setPreview}
                  onDelete={setDeleting}
                />
              ))}
            </Box>
          </Box>
        )}
      </Box>
      {editing && (
        <CodeEditor
          key={editing === "new" ? "new" : editing.id}
          code={editing === "new" ? null : editing}
          onClose={closeEditor}
        />
      )}
      <Dialog open={preview !== null} onOpenChange={changePreview}>
        {preview && (
          <DialogPopup>
            <DialogHeader>
              <DialogTitle>{preview.name}</DialogTitle>
              <DialogDescription>
                Download the QR code for this stable URL.
              </DialogDescription>
            </DialogHeader>
            <DialogPanel>
              <QrPreview value={preview.url} />
              <Text className={stylex.props(styles.url).className}>
                {preview.url}
              </Text>
            </DialogPanel>
          </DialogPopup>
        )}
      </Dialog>
      <Dialog open={deleting !== null} onOpenChange={changeDelete}>
        {deleting && (
          <DialogPopup>
            <DialogHeader>
              <DialogTitle>Delete {deleting.name}?</DialogTitle>
              <DialogDescription>
                This permanently deletes the code. Its QR URL will no longer
                work. This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <Form
              action={`/codes/${encodeURIComponent(deleting.id)}`}
              method="delete"
              onSuccess={closeDelete}
              disableWhileProcessing
            >
              {({ processing, errors }) => (
                <>
                  <DialogPanel>
                    <Box
                      role="alert"
                      className={stylex.props(styles.error).className}
                    >
                      {Object.values(errors).join(" ")}
                    </Box>
                  </DialogPanel>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={closeDelete}
                      disabled={processing}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="destructive"
                      disabled={processing}
                      loading={processing}
                    >
                      Delete permanently
                    </Button>
                  </DialogFooter>
                </>
              )}
            </Form>
          </DialogPopup>
        )}
      </Dialog>
    </QrLayout>
  )
}

export function CodeRow({
  code,
  onEdit,
  onPreview,
  onDelete,
}: {
  code: Code
  onEdit: (code: Code) => void
  onPreview: (code: Code) => void
  onDelete: (code: Code) => void
}) {
  const handlePreview = useEventCallback(() => onPreview(code))
  const handleEdit = useEventCallback(() => onEdit(code))
  const handleDelete = useEventCallback(() => onDelete(code))
  const trashed = code.status === "in_trash"

  return (
    <Box render={<article />} className={stylex.props(styles.row).className}>
      <Box className={stylex.props(styles.rowIcon).className}>
        <QrCodeIcon size={20} aria-hidden="true" />
      </Box>
      <Box className={stylex.props(styles.details).className}>
        <Box className={stylex.props(styles.nameLine).className}>
          <Heading
            render={
              <h3 className={stylex.props(styles.name).className}>
                {code.name}
              </h3>
            }
          />
          <Badge variant="outline">
            {trashed
              ? "In trash"
              : code.status === "draft"
                ? "Draft"
                : "Active"}
          </Badge>
        </Box>
        <Text className={stylex.props(styles.destination).className}>
          {code.destination}
        </Text>
        <Text className={stylex.props(styles.scanCount).className}>
          {code.scans.toLocaleString()} {code.scans === 1 ? "scan" : "scans"}
        </Text>
      </Box>
      <Box className={stylex.props(styles.actions).className}>
        {!trashed && (
          <>
            <Button size="sm" variant="outline" onClick={handlePreview}>
              Preview
            </Button>
            <Button size="sm" variant="outline" onClick={handleEdit}>
              Edit
            </Button>
          </>
        )}
        <Form
          action={`/codes/${encodeURIComponent(code.id)}`}
          method="patch"
          disableWhileProcessing
        >
          {({ processing, errors }) => (
            <>
              <input type="hidden" name="name" value={code.name} />
              <input
                type="hidden"
                name="destination"
                value={code.destination}
              />
              <input
                type="hidden"
                name="status"
                value={trashed ? "draft" : "in_trash"}
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                disabled={processing}
                loading={processing}
              >
                {trashed ? "Restore as draft" : "Move to trash"}
              </Button>
              <Box
                role="alert"
                className={stylex.props(styles.error).className}
              >
                {Object.values(errors).join(" ")}
              </Box>
            </>
          )}
        </Form>
        {trashed && (
          <Button
            size="sm"
            variant="destructive-outline"
            onClick={handleDelete}
          >
            Delete
          </Button>
        )}
      </Box>
    </Box>
  )
}

function focusError() {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
  )
}

export function CodeEditor({
  code,
  onClose,
}: {
  code: Code | null
  onClose: () => void
}) {
  const changeOpen = useEventCallback((open: boolean) => {
    if (!open) onClose()
  })

  const [status, setStatus] = useState(
    code?.status === "draft" ? "draft" : "active",
  )

  const changeStatus = useEventCallback((value: string | null) => {
    if (value) setStatus(value)
  })

  return (
    <Dialog open onOpenChange={changeOpen}>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{code ? "Edit QR code" : "Create QR code"}</DialogTitle>
          <DialogDescription>
            {code
              ? "Change where this code points without replacing it."
              : "Create a saved code you can update later."}
          </DialogDescription>
        </DialogHeader>
        <Form
          action={code ? `/codes/${encodeURIComponent(code.id)}` : "/codes"}
          method={code ? "patch" : "post"}
          onSuccess={onClose}
          onError={focusError}
          disableWhileProcessing
        >
          {({ errors, processing }) => (
            <>
              <DialogPanel>
                <Box className={stylex.props(styles.fields).className}>
                  <Box className={stylex.props(styles.field).className}>
                    <label
                      htmlFor="code-name"
                      className={stylex.props(styles.label).className}
                    >
                      Name
                    </label>
                    <Input
                      id="code-name"
                      name="name"
                      defaultValue={code?.name ?? ""}
                      placeholder="e.g. Storefront"
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? "name-error" : undefined}
                    />
                    {errors.name && (
                      <Text
                        id="name-error"
                        role="alert"
                        className={stylex.props(styles.error).className}
                      >
                        {errors.name}
                      </Text>
                    )}
                  </Box>
                  <Box className={stylex.props(styles.field).className}>
                    <label
                      htmlFor="code-destination"
                      className={stylex.props(styles.label).className}
                    >
                      Destination URL
                    </label>
                    <Input
                      id="code-destination"
                      name="destination"
                      type="url"
                      defaultValue={code?.destination ?? ""}
                      placeholder="https://example.com"
                      aria-invalid={!!errors.destination}
                      aria-describedby={
                        errors.destination ? "destination-error" : undefined
                      }
                    />
                    {errors.destination && (
                      <Text
                        id="destination-error"
                        role="alert"
                        className={stylex.props(styles.error).className}
                      >
                        {errors.destination}
                      </Text>
                    )}
                  </Box>
                  <Box className={stylex.props(styles.field).className}>
                    <label
                      htmlFor="code-status"
                      id="status-label"
                      className={stylex.props(styles.label).className}
                    >
                      Status
                    </label>
                    <Select
                      value={status}
                      onValueChange={changeStatus}
                      name="status"
                    >
                      <SelectTrigger
                        aria-labelledby="status-label"
                        aria-invalid={!!errors.status}
                        aria-describedby={
                          errors.status ? "status-error" : undefined
                        }
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectPopup>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                      </SelectPopup>
                    </Select>
                    {errors.status && (
                      <Text
                        id="status-error"
                        role="alert"
                        className={stylex.props(styles.error).className}
                      >
                        {errors.status}
                      </Text>
                    )}
                  </Box>
                  <Box
                    role="alert"
                    className={stylex.props(styles.error).className}
                  >
                    {Object.entries(errors)
                      .filter(
                        ([key]) =>
                          !["name", "destination", "status"].includes(key),
                      )
                      .map(([, value]) => value)
                      .join(" ")}
                  </Box>
                </Box>
              </DialogPanel>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={processing}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={processing}
                  loading={processing}
                >
                  {code ? "Save changes" : "Create QR code"}
                </Button>
              </DialogFooter>
            </>
          )}
        </Form>
      </DialogPopup>
    </Dialog>
  )
}

export { Dashboard as default }

const styles = stylex.create({
  page: {
    display: "grid",
    gap: "3rem",
    paddingBlock: {
      default: "2rem 4rem",
      "@media (min-width: 640px)": "3.5rem 5rem",
    },
  },
  header: {
    display: "flex",
    flexDirection: { default: "column", "@media (min-width: 640px)": "row" },
    alignItems: {
      default: "flex-start",
      "@media (min-width: 640px)": "center",
    },
    justifyContent: "space-between",
    gap: "1.5rem",
  },
  headingGroup: { display: "grid", gap: "0.5rem" },
  heading: {
    fontSize: { default: "1.875rem", "@media (min-width: 640px)": "2.25rem" },
    fontWeight: 600,
    letterSpacing: "-0.04em",
    lineHeight: 1.15,
    margin: 0,
  },
  subtitle: {
    color: tokens["--muted-foreground"],
    fontSize: "0.9375rem",
    margin: 0,
  },
  section: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "1.25rem",
    minWidth: 0,
  },
  sectionHeader: {
    alignItems: "flex-start",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "1rem",
  },
  sectionTitle: {
    fontSize: "1.125rem",
    fontWeight: 600,
    letterSpacing: "-0.02em",
    margin: 0,
  },
  caption: {
    color: tokens["--muted-foreground"],
    fontSize: "0.875rem",
    lineHeight: 1.5,
    margin: "0.35rem 0 0",
  },
  count: {
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    whiteSpace: "nowrap",
  },
  list: {
    borderColor: tokens["--border"],
    borderRadius: "0.75rem",
    borderStyle: "solid",
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    alignItems: {
      default: "flex-start",
      "@media (min-width: 768px)": "center",
    },
    borderBlockEndColor: tokens["--border"],
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: { default: 1, ":last-child": 0 },
    display: "flex",
    flexWrap: "wrap",
    gap: "1rem",
    padding: "1.25rem",
  },
  rowIcon: {
    alignItems: "center",
    backgroundColor: tokens["--muted"],
    borderColor: tokens["--border"],
    borderRadius: "0.625rem",
    borderStyle: "solid",
    borderWidth: 1,
    display: "flex",
    flexShrink: 0,
    height: "2.75rem",
    justifyContent: "center",
    width: "2.75rem",
  },
  details: { flex: "1 1 14rem", minWidth: 0 },
  nameLine: {
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: "0.5rem",
  },
  name: {
    fontSize: "0.9375rem",
    fontWeight: 600,
    margin: 0,
    overflowWrap: "anywhere",
  },
  destination: {
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    margin: "0.3rem 0 0",
    overflowWrap: "anywhere",
  },
  scanCount: {
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    margin: "0.4rem 0 0",
  },
  actions: {
    alignItems: "flex-start",
    display: "flex",
    flexWrap: "wrap",
    gap: "0.5rem",
  },
  empty: {
    alignItems: "center",
    borderColor: tokens["--border"],
    borderRadius: "0.75rem",
    borderStyle: "dashed",
    borderWidth: 1,
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    padding: "3.5rem 1.5rem",
    textAlign: "center",
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: tokens["--muted"],
    borderColor: tokens["--border"],
    borderRadius: "0.75rem",
    borderStyle: "solid",
    borderWidth: 1,
    display: "flex",
    height: "3rem",
    justifyContent: "center",
    width: "3rem",
  },
  emptyTitle: { fontSize: "1rem", fontWeight: 600, margin: 0 },
  fields: { display: "grid", gap: "1.25rem" },
  field: { display: "grid", gap: "0.5rem" },
  label: { fontSize: "0.875rem", fontWeight: 500 },
  error: {
    color: tokens["--destructive-foreground"],
    fontSize: "0.8125rem",
    margin: 0,
  },
  url: {
    color: tokens["--muted-foreground"],
    fontSize: "0.8125rem",
    marginBlock: "1rem 0",
    overflowWrap: "anywhere",
  },
})
