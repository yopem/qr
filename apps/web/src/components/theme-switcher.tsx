import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectPrimitive,
} from "@/components/ui/select"
import { useTheme } from "@/themes/use-theme"

const choices = {
  light: { label: "Light", icon: SunIcon },
  dark: { label: "Dark", icon: MoonIcon },
  system: { label: "System", icon: MonitorIcon },
}

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  const { icon: ThemeIcon, label } = choices[theme]
  const name = `Theme: ${label}`

  return (
    <Select value={theme} onValueChange={setTheme}>
      <SelectPrimitive.Trigger
        aria-label={name}
        title={name}
        render={<Button variant="outline" size="icon-sm" />}
      >
        <ThemeIcon size={18} aria-hidden="true" />
      </SelectPrimitive.Trigger>
      <SelectPopup align="end">
        <SelectItem value="light">Light</SelectItem>
        <SelectItem value="dark">Dark</SelectItem>
        <SelectItem value="system">System</SelectItem>
      </SelectPopup>
    </Select>
  )
}
