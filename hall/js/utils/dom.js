export const $ = (id) => document.getElementById(id);

// Makes text safe to place inside HTML.
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
