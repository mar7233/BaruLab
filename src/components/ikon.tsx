/**
 * Icon set: Phosphor (duotone). Components are exported under short names
 * so pages stay readable; change DEFAULT_WEIGHT to restyle every icon at once.
 */
import type { ComponentType, SVGProps } from 'react'
import {
  ArrowClockwise as PArrowClockwise,
  ArrowLeft as PArrowLeft,
  ArrowRight as PArrowRight,
  ArrowSquareOut as PArrowSquareOut,
  ArrowUpRight as PArrowUpRight,
  ArrowsOut as PArrowsOut,
  Atom as PAtom,
  BookOpen as PBookOpen,
  Buildings as PBuildings,
  CalendarCheck as PCalendarCheck,
  CalendarPlus as PCalendarPlus,
  Camera as PCamera,
  CaretDown as PCaretDown,
  CaretLeft as PCaretLeft,
  CaretRight as PCaretRight,
  Check as PCheck,
  CheckCircle as PCheckCircle,
  Circuitry as PCircuitry,
  ClipboardText as PClipboardText,
  Clock as PClock,
  Cpu as PCpu,
  Desktop as PDesktop,
  DeviceMobile as PDeviceMobile,
  DownloadSimple as PDownloadSimple,
  Envelope as PEnvelope,
  EnvelopeSimpleOpen as PEnvelopeSimpleOpen,
  Eye as PEye,
  EyeSlash as PEyeSlash,
  FileLock as PFileLock,
  FileText as PFileText,
  Flame as PFlame,
  Flask as PFlask,
  Gear as PGear,
  Info as PInfo,
  Key as PKey,
  List as PList,
  ListChecks as PListChecks,
  Lock as PLock,
  MagnifyingGlass as PMagnifyingGlass,
  MagnifyingGlassMinus as PMagnifyingGlassMinus,
  Microscope as PMicroscope,
  Pause as PPause,
  Play as PPlay,
  Question as PQuestion,
  Scroll as PScroll,
  ShieldCheck as PShieldCheck,
  ShieldWarning as PShieldWarning,
  SignOut as PSignOut,
  Sparkle as PSparkle,
  Stack as PStack,
  Timer as PTimer,
  Tray as PTray,
  UploadSimple as PUploadSimple,
  User as PUser,
  UserPlus as PUserPlus,
  Users as PUsers,
  Warning as PWarning,
  WarningOctagon as PWarningOctagon,
  Wrench as PWrench,
  X as PX,
  XCircle as PXCircle,
  type IconProps,
  type IconWeight,
} from '@phosphor-icons/react'

const DEFAULT_WEIGHT: IconWeight = 'duotone'

export type LucideIcon = ComponentType<IconProps & SVGProps<SVGSVGElement>>

const w = (C: ComponentType<IconProps>): LucideIcon => {
  const Wrapped = (p: IconProps) => <C weight={DEFAULT_WEIGHT} {...p} />
  Wrapped.displayName = C.displayName
  return Wrapped as LucideIcon
}

export const AlertOctagon = w(PWarningOctagon)
export const AlertTriangle = w(PWarning)
export const ArrowLeft = w(PArrowLeft)
export const ArrowRight = w(PArrowRight)
export const ArrowUpRight = w(PArrowUpRight)
export const Atom = w(PAtom)
export const BookOpen = w(PBookOpen)
export const Building2 = w(PBuildings)
export const CalendarCheck = w(PCalendarCheck)
export const CalendarPlus = w(PCalendarPlus)
export const Camera = w(PCamera)
export const Check = w(PCheck)
export const CheckCircle2 = w(PCheckCircle)
export const ChevronDown = w(PCaretDown)
export const ChevronLeft = w(PCaretLeft)
export const ChevronRight = w(PCaretRight)
export const CircuitBoard = w(PCircuitry)
export const ClipboardCheck = w(PListChecks)
export const ClipboardList = w(PClipboardText)
export const Clock = w(PClock)
export const Cog = w(PGear)
export const Download = w(PDownloadSimple)
export const ExternalLink = w(PArrowSquareOut)
export const Eye = w(PEye)
export const EyeOff = w(PEyeSlash)
export const FileLock2 = w(PFileLock)
export const FileText = w(PFileText)
export const Flame = w(PFlame)
export const FlaskConical = w(PFlask)
export const Inbox = w(PTray)
export const Info = w(PInfo)
export const KeyRound = w(PKey)
export const Layers = w(PStack)
export const Lock = w(PLock)
export const LogOut = w(PSignOut)
export const Mail = w(PEnvelope)
export const MailCheck = w(PEnvelopeSimpleOpen)
export const MailQuestion = w(PQuestion)
export const Maximize = w(PArrowsOut)
export const Menu = w(PList)
export const Microscope = w(PMicroscope)
export const Monitor = w(PDesktop)
export const RefreshCw = w(PArrowClockwise)
export const ScrollText = w(PScroll)
export const Search = w(PMagnifyingGlass)
export const SearchX = w(PMagnifyingGlassMinus)
export const ShieldAlert = w(PShieldWarning)
export const ShieldCheck = w(PShieldCheck)
export const Smartphone = w(PDeviceMobile)
export const Timer = w(PTimer)
export const Upload = w(PUploadSimple)
export const UserPlus = w(PUserPlus)
export const UserRound = w(PUser)
export const Users = w(PUsers)
export const Wrench = w(PWrench)
export const X = w(PX)
export const XCircle = w(PXCircle)
export const Cpu = w(PCpu)
export const Play = w(PPlay)
export const Pause = w(PPause)
export const Sparkle = w(PSparkle)
