# Student Task Management & Grade Tracking App - Design Guidelines

## Design Approach
**System Selected:** Modern Productivity System (inspired by Linear, Notion, Todoist)
**Rationale:** Information-dense productivity app requiring clarity, efficiency, and data visualization capabilities.

## Typography System
**Primary Font:** Inter (Google Fonts) - excellent for data-heavy interfaces
- Headings: 600 weight, 24-32px
- Subheadings: 500 weight, 16-20px  
- Body: 400 weight, 14-16px
- Data/Metrics: 500-600 weight, 14-18px
- Small labels: 400 weight, 12-14px

## Layout System
**Spacing Units:** Tailwind units of 1, 2, 4, 6, 8 for tight, functional layouts
**Container Strategy:**
- Sidebar navigation: Fixed 240px-280px width
- Main content: max-w-7xl with px-6 to px-8
- Cards/Panels: Consistent p-4 to p-6 internal spacing
- Grid gaps: gap-4 for cards, gap-6 for major sections

## Core Application Structure

### Sidebar Navigation (Left, Fixed)
- Logo/Brand at top with h-12 to h-16
- Quick stats summary (GPA, tasks due today)
- Navigation items with icons (Dashboard, Tasks, Grades, Schedule, Settings)
- Subtle active state indicators
- Collapsible on mobile (hamburger menu)

### Dashboard Layout (Main Content Area)

**Top Stats Bar:**
Three-column grid (grid-cols-3) displaying:
- Current GPA with trend indicator
- Tasks due today/this week  
- Upcoming assignments count
Each stat in a subtle card with p-4, rounded corners

**Grade Insights Section:**
- Mixed layout: 2/3 width chart + 1/3 width subject breakdown
- Interactive grade visualization (line/bar chart using Chart.js)
- Subject cards in vertical stack showing: Subject name, current grade, recent trend icon

**Urgent Tasks Panel:**
- Prominent positioning below stats
- Task cards with left border accent indicating urgency (red for overdue, amber for due soon, blue for upcoming)
- Each card includes: Task title, subject tag, due date/time, checkbox for completion
- Max height with scroll for long lists

**Schedule Preview:**
- Weekly calendar grid view
- Time slots on Y-axis, days on X-axis
- Color-coded blocks for different subjects (using soft palette)
- Click to expand/edit

### Tasks View (Separate Page)
- Tabbed interface: All Tasks | Due Today | By Subject | Completed
- Filterable/sortable list with multi-column layout
- Kanban board alternative view option
- Quick-add task input always visible at top

### Grades View
- Subject cards grid (grid-cols-2 lg:grid-cols-3)
- Each card: Subject name, current grade, assignment breakdown list, grade distribution mini-chart
- Expandable details for assignment history

### Schedule Generator
- Two-column layout: Input form (left) + Preview (right)
- Input: Course selection, time preferences, constraints
- Live preview updates as inputs change
- Export/save options prominently placed

## Component Library

**Cards/Panels:**
- Subtle border, rounded-lg
- Minimal shadow (shadow-sm)
- Hover: slight shadow increase (shadow-md transition)

**Buttons:**
- Primary: Solid background for main actions
- Secondary: Bordered outline for alternatives  
- Small icon buttons for inline actions
- Consistent h-9 to h-10 height

**Forms:**
- Clean input fields with border-2 focus states
- Clear labels above inputs
- Inline validation feedback
- Grouped related fields with spacing

**Subject Tags:**
- Pill-shaped badges (rounded-full)
- Soft background colors with matching text
- Small text (text-sm), compact padding (px-3 py-1)

**Data Visualizations:**
- Use Chart.js for grade trends and insights
- Minimal grid lines, clear axis labels
- Tooltips on hover for detailed data
- Match subject color coding throughout

**Urgency Indicators:**
- Left border accent on task cards (border-l-4)
- Red: Overdue tasks
- Amber: Due within 24-48 hours
- Blue: Upcoming (3-7 days)
- Subtle background tint matching border

## Mobile Responsiveness
- Sidebar collapses to hamburger menu
- Three-column stats become single column stack
- Charts maintain readability with horizontal scroll if needed
- Tasks switch to full-width cards
- Schedule switches to day-by-day scrollable view

## Images
**No hero image required** - this is an application interface, not a marketing page. Focus on functional, data-rich layouts that students interact with daily.

**Icon Usage:**
- Heroicons for UI elements via CDN
- Subject-specific icons in schedule/grade views
- Trend arrows for grade movement
- Checkboxes/radio buttons for task completion

## Animations
Minimal and purposeful only:
- Smooth page transitions (200ms)
- Checkbox completion animation
- Chart data loading states
- Sidebar collapse/expand

This creates a professional, efficient productivity application optimized for daily student use with clear information hierarchy and intuitive navigation.