'use client'

import type * as React from 'react'
import {
  Activity,
  BookOpen,
  BookUser,
  Database,
  HeartPulse,
} from 'lucide-react'

import { NavMain } from '#/components/nav-main.tsx'
import { NavSub } from '#/components/nav-sub'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from '#/components/ui/sidebar.tsx'
import { Link } from '@tanstack/react-router'

const data = {
  navMain: [
    {
      title: 'Manga',
      url: '#',
      icon: BookOpen,
      isActive: true,
      items: [
        {
          title: 'Manga List',
          url: '/admin/mangas',
        },
        {
          title: 'Create New',
          url: '/admin/mangas/new',
        },
        {
          title: 'Authors',
          url: '/admin/authors',
        },
        {
          title: 'Genres',
          url: '/admin/genres',
        },
      ],
    },
    {
      title: 'Translators',
      url: '/admin/translators',
      icon: BookUser,
    },
  ],
  navSub: [
    {
      name: 'Metadata sources',
      url: '/admin/metadata-sources',
      icon: Database,
    },
    {
      name: 'Tracking',
      url: '/admin/tracking',
      icon: Activity,
    },
    {
      name: 'Health',
      url: '/admin/health',
      icon: HeartPulse,
    },
  ],
}

export function AdminSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-foreground text-background">
            <BookOpen className="size-5" />
          </div>
          <span className="font-heading text-lg font-semibold tracking-tight">
            Manga Reader
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSub items={data.navSub} />
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
