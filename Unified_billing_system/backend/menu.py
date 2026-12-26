"""Shared collapsible sidebar navigation for the Unified Billing System."""
import re
from html import escape

MENU_GROUPS = [
    {"label": "Dashboard", "url": "/dashboard.html", "icon": "dashboard"},
    {"label": "Customers", "icon": "users", "children": [
        ("Add Customer", "/create_customer.html"),
        ("Search Customers", "/search_customer.html"),
        ("Update Customer", "/update_customer.html"),
        ("Customer Status", "/deactivate_customer.html"),
    ]},
    {"label": "User Access", "icon": "shield", "children": [
        ("Create User", "/create_user.html"),
        ("Roles & Permissions", "/assign_role.html"),
    ]},
    {"label": "Subscriptions", "url": "/subscription/subscription.html", "icon": "refresh"},
    {"label": "Pricing", "url": "/pricing/invoice.html", "icon": "tag"},
    {"label": "Usage", "icon": "clock", "children": [
        ("Enter Usage", "/usage_entry/user.management.html"),
        ("Usage History", "/usage_history/usage_management.html"),
        ("Usage Charges", "/usage_charges/index.html"),
    ]},
    {"label": "Invoices", "icon": "file", "children": [
        ("Generate Invoice", "/uc16/"),
        ("Invoice Summary", "/uc17/"),
        ("Invoice History", "/uc20/"),
    ]},
    {"label": "Payments", "icon": "card", "children": [
        ("Payments", "/uc21/"),
        ("Payment Status", "/uc22/"),
    ]},
    {"label": "Logout", "url": "/logout.html", "icon": "logout"},
]

ICONS = {
    "dashboard": '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    "users": '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/>',
    "shield": '<path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    "refresh": '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
    "tag": '<path d="M2 5v6l9 9a2 2 0 0 0 3 0l4-4a2 2 0 0 0 0-3L9 4H3a1 1 0 0 0-1 1Z"/><path d="m15 5 6.5 6.5a3 3 0 0 1 0 4L18 19M6.5 8.5h.01"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "file": '<path d="M6 2h9l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM14 2v6h6M8 13h8M8 17h8"/>',
    "card": '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    "logout": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    "panel": '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path class="ubs-arrow" d="m16 15-3-3 3-3"/>',
}

def _icon(name):
    return f'<svg class="ubs-svg" viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>'

PROFILE = (
    '<div class="ubs-profile">'
    '<span class="ubs-avatar">'
    '<img src="/profile.jpg" alt="Profile photo">'
    '</span><a class="ubs-logout" href="/logout.html">Logout</a></div>'
)

def clean_header(html, profile=False):
    """Keeps only the title in the page header, plus the profile on signed-in pages."""
    def rebuild(match):
        opening, inner, closing = match.groups()
        inner = re.sub(r"<img\b[^>]*class=\"logo\"[^>]*>|<p\b.*?</p>", "", inner, flags=re.S)
        if profile:
            opening = opening[:-1] + ' data-ubs-header>'
            inner += PROFILE
        return opening + inner + closing
    return re.sub(r"(<header\b[^>]*>)(.*?)(</header>)", rebuild, html, count=1, flags=re.S)

def _sidebar_html():
    parts = [
        '<div class="ubs-shell">',
        '<aside class="ubs-sidebar" id="ubsSidebar" aria-label="Main navigation">',
        '<div class="ubs-side-top">',
        '<button class="ubs-collapse-btn" id="ubsCollapseBtn" type="button" aria-label="Collapse sidebar" title="Collapse sidebar">' + _icon("panel") + '</button>',
        '<span class="ubs-side-caption">UBS</span>',
        '</div><nav class="ubs-side-nav">'
    ]
    for item in MENU_GROUPS:
        label = escape(item["label"])
        icon = _icon(item["icon"])
        if item.get("children"):
            children = "".join(
                f'<a class="ubs-sub-link" href="{escape(url, quote=True)}">{escape(name)}</a>'
                for name, url in item["children"]
            )
            parts.append(
                f'<section class="ubs-nav-group">'
                f'<button class="ubs-nav-trigger" type="button" aria-expanded="false" title="{label}">'
                f'<span class="ubs-nav-icon" aria-hidden="true">{icon}</span>'
                f'<span class="ubs-nav-label">{label}</span><span class="ubs-chevron">›</span></button>'
                f'<div class="ubs-submenu">{children}</div></section>'
            )
        else:
            parts.append(
                f'<a class="ubs-nav-link" href="{escape(item["url"], quote=True)}" title="{label}">'
                f'<span class="ubs-nav-icon" aria-hidden="true">{icon}</span>'
                f'<span class="ubs-nav-label">{label}</span></a>'
            )
    parts.extend(['</nav></aside>', '<div class="ubs-main-area">'])
    return "".join(parts)

def add_menu(response):
    if response.status_code != 200 or response.mimetype != "text/html":
        return response
    response.direct_passthrough = False
    html = response.get_data(as_text=True)
    if 'id="ubsSidebar"' in html:
        return response

    html = clean_header(html, profile=True)

    # Replace the page's old horizontal navigation, or insert the sidebar after header.
    html, replaced = re.subn(r"<nav\b.*?</nav>", lambda m: _sidebar_html(), html,
                             count=1, flags=re.S | re.I)
    if not replaced:
        html, inserted = re.subn(r"</header>", "</header>" + _sidebar_html(), html,
                                 count=1, flags=re.I)
        if not inserted:
            html = re.sub(r"<body[^>]*>", lambda m: m.group(0) + _sidebar_html(),
                          html, count=1, flags=re.I)

    # Keep the original footer outside the application content wrapper.
    if re.search(r"<footer\b", html, flags=re.I):
        html = re.sub(r"<footer\b", "</div></div><footer", html, count=1, flags=re.I)
    else:
        html = re.sub(r"</body>", "</div></div></body>", html, count=1, flags=re.I)

    assets = (
        '<link rel="stylesheet" href="/ubs-sidebar.css">'
        '<script src="/ubs-sidebar.js" defer></script>'
    )
    if re.search(r"</head>", html, flags=re.I):
        html = re.sub(r"</head>", assets + "</head>", html, count=1, flags=re.I)
    response.set_data(html)
    return response
