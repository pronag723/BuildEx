
import {
  ArrowLeft, ArrowRight, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Menu, X,
  Search, SlidersHorizontal, Check, Plus, Minus, Pencil, Trash2, Upload, Maximize2,
  ExternalLink, RefreshCw, LogOut, Copy,
  User, Users, MessageCircle, Send, ImagePlus, Image as ImageIcon, Flag, ShieldCheck,
  Bell, Heart, Hammer, Mail,
  Sun, Moon,
  AtSign, CirclePlay, Video, Music, Camera, Link2,
  Eye, EyeOff, Calendar, Star, ChartColumn, Globe,
  Share2, Pin, Clock, Briefcase, Tag, LayoutGrid, Bookmark,
  CircleAlert, Lock, LayoutDashboard, Ban,
  LifeBuoy, BadgeCheck, SquarePen, Ellipsis, BellOff,
  Box,
  Hash, CircleHelp, BookOpen, Lightbulb, House,
  UsersRound, Trophy, Download, FileArchive, MessagesSquare, Reply,
} from "lucide-react";

export const ICONS = {
  arrowLeft: ArrowLeft,
  arrowRight: ArrowRight,
  chevronDown: ChevronDown,
  chevronUp: ChevronUp,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  menu: Menu,
  close: X,
  search: Search,
  filters: SlidersHorizontal,
  check: Check,
  plus: Plus,
  minus: Minus,
  pencil: Pencil,
  trash: Trash2,
  upload: Upload,
  expand: Maximize2,
  external: ExternalLink,
  refresh: RefreshCw,
  logout: LogOut,
  copy: Copy,

  user: User,
  users: Users,
  chat: MessageCircle,
  send: Send,
  photo: ImagePlus,
  image: ImageIcon,
  flag: Flag,
  shield: ShieldCheck,
  bell: Bell,
  heart: Heart,
  hammer: Hammer,
  mail: Mail,

  sun: Sun,
  moon: Moon,

  at: AtSign,
  play: CirclePlay,
  video: Video,
  music: Music,
  camera: Camera,
  link: Link2,

  eye: Eye,
  eyeOff: EyeOff,
  calendar: Calendar,
  star: Star,
  chart: ChartColumn,
  globe: Globe,

  share: Share2,
  pin: Pin,
  clock: Clock,
  briefcase: Briefcase,
  tag: Tag,
  grid: LayoutGrid,
  bookmark: Bookmark,

  alert: CircleAlert,
  lock: Lock,
  arrange: LayoutDashboard,
  none: Ban,

  support: LifeBuoy,
  verified: BadgeCheck,
  newChat: SquarePen,
  more: Ellipsis,
  bellOff: BellOff,
  cube: Box,

  hash: Hash,
  help: CircleHelp,
  book: BookOpen,
  bulb: Lightbulb,
  home: House,
  team: UsersRound,
  trophy: Trophy,
  download: Download,
  file: FileArchive,
  chatRoom: MessagesSquare,
  reply: Reply,
};

export function Icon({ name, size = 18, strokeWidth = 1.75, filled = false, className = "", ...rest }) {
  const Cmp = ICONS[name];
  if (!Cmp) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`[icons] Unknown icon key: "${name}"`);
    }
    return null;
  }
  return (
    <Cmp
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
      {...rest}
    />
  );
}
