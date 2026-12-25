/*
 * n1mm_rotor_web.c — Web interface for N1MM Rotor Server
 *
 * Connects to n1mm_rotor_server via Unix socket (same as the GUI).
 * Serves a web UI on a configurable HTTP port (default 80).
 * Forwards GOTO/STORM commands to the server via UDP (same as the GUI).
 *
 * Tabs:
 *   Rotors — compass cards, click to send GOTO (password-protected)
 *   Meteo  — weather cards, wind rose, wind history graph
 *
 * Built by PA5DJ
 */

#define _POSIX_C_SOURCE 200809L

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <stdarg.h>
#include <errno.h>
#include <signal.h>
#include <time.h>
#include <ctype.h>
#include <pthread.h>
#include <unistd.h>
#include <fcntl.h>
#include <dirent.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/statvfs.h>
#include <sys/time.h>
#include <sys/un.h>
#include <sys/wait.h>
#include <arpa/inet.h>
#include <netinet/in.h>
#include <math.h>
#include <limits.h>
#include <stdint.h>
#include <crypt.h>
#include <sys/reboot.h>
#include <zlib.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

/* ─── Constants ─────────────────────────────────────────────────────────── */
#define VERSION          "2.18.3"
#define DEFAULT_CONFIG   "/etc/n1mm_rotor_server/n1mm_rotor_server.conf"
#define GUI_SOCK_PATH    "/tmp/n1mm_rotor_server.sock"
#define WWW_DIR          "/etc/n1mm_rotor_server/www"
#define MAX_ROTORS       16
#define MAX_LINE         512
#define MAX_SSE_CLIENTS  16
#define TOKEN_LEN        32
#define MAX_TOKENS       32

#define WIND_HIST_DAT         "/etc/n1mm_rotor_server/wind_hist.dat"
#define WIND_HIST_DAT_HOURS   48
#define WIND_HIST_DAT_INTVL_S 300   /* one record per 5 minutes */

#define JISNAN(v)  (!((v)==(v)))

/* ─── JSON helpers (used by config parser — must precede it) ─────────────── */
static double json_field_d(const char *json, const char *key)
{
    char needle[64]; snprintf(needle,sizeof(needle),"\"%s\":",key);
    const char *p = strstr(json,needle); if (!p) return (double)__builtin_nan("");
    p = strchr(p,':'); if (!p) return (double)__builtin_nan("");
    return atof(p+1);
}
/* As it was up to v2.18.1: stops at any quote and keeps backslashes */
static int json_field_raw(const char *json, const char *key, char *out, size_t sz)
{
    char needle[64]; snprintf(needle,sizeof(needle),"\"%s\":\"",key);
    const char *p = strstr(json,needle); if (!p) { out[0]='\0'; return -1; }
    p += strlen(needle);
    size_t i = 0;
    while (*p && *p != '"' && i+1 < sz) out[i++] = *p++;
    out[i] = '\0'; return 0;
}

/* Text field with \" \\ and \/ undone. Control characters are dropped: the
 * values go into the config file, one per line. */
static int json_field_s(const char *json, const char *key, char *out, size_t sz)
{
    char needle[64]; snprintf(needle,sizeof(needle),"\"%s\":\"",key);
    const char *p = strstr(json,needle); if (!p) { out[0]='\0'; return -1; }
    p += strlen(needle);
    size_t i = 0;
    while (*p && *p != '"' && i+1 < sz) {
        if (*p == '\\') {
            p++;
            if (!*p) break;
            if (*p != '"' && *p != '\\' && *p != '/') {     /* \n \t \u0001 … */
                int skip = *p == 'u' ? 5 : 1;
                while (skip-- > 0 && *p && *p != '"') p++;
                continue;
            }
        } else if ((unsigned char)*p < 0x20) { p++; continue; }
        out[i++] = *p++;
    }
    out[i] = '\0'; return 0;
}

/* ─── Full config (mirrors server Config + RotorCfg) ────────────────────── */
typedef struct {
    char name[64];
    char by_path[256];
    char serial[64];
    char protocol[16];   /* "YAESU" | "PROSISTEL" */
    int  baud;
    int  offset;         /* heading offset -180..180 */
    int  storm_enabled;
    int  storm_offset;
    int  always_controllable;
    int  simulate;
    int  return_timeout_min;
    double pos_lat, pos_lon; /* mast GPS position in decimal degrees, for the Map tab */
    double map_line_len_m; /* Map tab: direction-line length in meters (0/unset = default) */
    char prop_band[64];    /* VOACAP overlay bands, CSV ("20m,40m"; "" = off) */
    char bands[96];        /* bands the antenna covers, CSV — clients follow N1MM's band with it */
} WebRotorCfg;

typedef struct {
    /* Server */
    int  cmd_port, bcast_port, bcast_port2;
    char bcast_addr[256];
    int  idle_ms, moving_ms;
    char logfile[256];
    /* Rotors */
    int         num_rotors;
    WebRotorCfg rotors[MAX_ROTORS];
    /* Wind */
    int    wind_enabled;
    char   wind_source[16];
    char   wind_priority[128];   /* CSV source priority list, highest first */
    double wind_lat, wind_lon;
    int    wind_interval_min;
    char   wind_serial_device[256];
    int    wind_serial_baud;
    int    wind_udp_port;
    char   wind_owm_apikey[64];
    char   wind_wapi_apikey[64];
    int    wind_ecowitt_port;
    char   wind_ecowitt_passkey[64];
    char   wind_ecowitt_fallback[16];
    int    wind_ecowitt_fallback_min;
    char   wind_ecowitt_fwd_host[128];
    int    wind_ecowitt_fwd_port;
    char   wind_ecowitt_fwd_path[128];
    int    wind_ecowitt_correction;
    char   wind_ecowitt_fwd_passkey[64];
    /* Storm */
    int    storm_enabled;
    int    storm_threshold_bft;
    int    storm_sustain_min;
    int    storm_release_min;
    int    storm_interval_min;
    int    storm_block_manual;
    /* Web */
    int  web_port;
    int  session_timeout_min;    /* inactivity timeout in minutes (default 60) */
    char web_password[64];       /* legacy admin password (role 2)             */
    char web_view_password[64];  /* legacy control password (role 0)           */
    /* SMTP mail notifications */
    int  smtp_enabled;
    char smtp_host[128];
    int  smtp_port;
    char smtp_security[12];      /* "none" | "ssl" | "starttls" */
    char smtp_user[96];
    char smtp_pass[96];
    char smtp_from[96];
    char smtp_to[192];
    int  smtp_ev_storm, smtp_ev_fallback, smtp_ev_rotor, smtp_ev_start;
    char web_base_url[160];      /* public URL of this server, used in mails  */
    /* VOACAP propagation overlay (data from an Open HamClock Backend) */
    int  prop_enabled;           /* overlay on rotor compasses on/off         */
    int  prop_watts;             /* TX power for the prediction (default 100) */
    char prop_mode[8];           /* CW | SSB | FT8 | FT4 | WSPR               */
    char prop_server[128];       /* OHB host (default ohb.hamclock.app)       */
    /* Accounts: role 0=user 1=manager 2=admin */
#define MAX_WEB_USERS 8
    int  num_users;
    struct {
        char name[32];
        char hash[128];
        int  role;
        char email[64];
        int  must_change;        /* 1 = temp password, force change at login */
    } users[MAX_WEB_USERS];
    /* Per-role permissions (checkboxes in the Accounts tab) */
    int  perm_user_control;      /* user may control rotors at all        (default 1) */
    int  perm_user_storm;        /* user may control during storm corr.   (default 0) */
    int  perm_mgr_storm_toggle;  /* manager may switch storm mode on/off  (default 1) */
    int  perm_mgr_rotors;        /* manager may edit rotor settings       (default 1) */
    int  perm_mgr_meteo;         /* manager may edit meteo settings       (default 1) */
    int  perm_mgr_storm_cfg;     /* manager may edit storm settings       (default 1) */
    int  perm_mgr_storm_control; /* manager may control during storm corr (default 1) */
    int  perm_mgr_logclear;      /* manager may clear the server log      (default 1) */
    int  perm_mgr_power;         /* manager may restart/reboot/shutdown   (default 0) */
} WebConfig;

static WebConfig g_cfg;
static char      g_config_path[512];

/* ─── Runtime state ──────────────────────────────────────────────────────── */
typedef struct {
    char   name[64];
    double current_az;
    double target_az;
    int    moving;
    int    has_data;
    int    storm_active;
    time_t last_rx;
    time_t last_manual_goto;   /* unix time of last manual GOTO (0 = none) */
} RotorState;

typedef struct {
    double dir;
    int    bft;
    double gust;
    double temp_c;
    double feels_like_c;
    double humidity_pct;
    double baro_hpa;
    double precip_mm;
    double uv_index;
    double solar_wm2;
    int    storm_active;
    int    correcting;
    int    timer_secs;
    int    fallback;
    time_t fetch_time;
    int    has_data;
} WindState;

/* Wind history ring buffer */
#define WIND_HIST_MAX 360
typedef struct { time_t ts; double dir; int bft; double gust; } WindHist;

static RotorState  g_rotors[MAX_ROTORS];
static int         g_num_rotors = 0;
static WindState   g_wind;
static WindHist    g_wind_hist[WIND_HIST_MAX];
static int         g_wind_hist_head = 0;
static int         g_wind_hist_count = 0;
static pthread_mutex_t g_state_lock = PTHREAD_MUTEX_INITIALIZER;

static volatile int g_running = 1;

/* Persistent wind/meteo history */
static time_t g_hist_dat_last  = 0;
static int    g_hist_dat_count = 0;

/* ─── Auth tokens ────────────────────────────────────────────────────────── */
#define TOKEN_IDLE_DEFAULT 3600
#define TOKEN_REMEMBER_SECS (30L*24*3600)  /* "remember me" logins: 30 days */
#define token_idle_secs() (g_cfg.session_timeout_min > 0 ? g_cfg.session_timeout_min * 60 : TOKEN_IDLE_DEFAULT)
/* role: 0 = user, 1 = manager, 2 = admin; user = account name ("" = legacy) */
typedef struct {
    char   tok[TOKEN_LEN+1];
    time_t last_used;
    int    role;
    char   user[32];
    int    remember;   /* 1 = "remember me": 30-day TTL, persisted on disk */
} AuthToken;
static AuthToken       g_tokens[MAX_TOKENS];
static pthread_mutex_t g_token_lock = PTHREAD_MUTEX_INITIALIZER;

/* TTL of one token: idle timeout, or 30 days for "remember me" logins */
static time_t token_ttl(const AuthToken *t)
{
    return t->remember ? (time_t)TOKEN_REMEMBER_SECS : (time_t)token_idle_secs();
}

/* Remembered tokens are persisted next to the config file so they survive a
 * restart of the web service. Format: one "token role last_used user" per
 * line, file mode 600. */
static void tokens_path(char *out, size_t outsz)
{
    snprintf(out, outsz, "%s", g_config_path);
    char *s = strrchr(out, '/');
    if (s) snprintf(s + 1, outsz - (size_t)(s + 1 - out), "web_tokens");
    else   snprintf(out, outsz, "web_tokens");
}

/* Must be called with g_token_lock held */
static void tokens_save_locked(void)
{
    char p[560]; tokens_path(p, sizeof(p));
    FILE *f = fopen(p, "w");
    if (!f) return;
    time_t now = time(NULL);
    for (int i = 0; i < MAX_TOKENS; i++)
        if (g_tokens[i].tok[0] && g_tokens[i].remember &&
            (now - g_tokens[i].last_used) <= (time_t)TOKEN_REMEMBER_SECS)
            fprintf(f, "%s %d %lld %s\n", g_tokens[i].tok, g_tokens[i].role,
                    (long long)g_tokens[i].last_used, g_tokens[i].user);
    fclose(f);
    chmod(p, 0600);
}

static void tokens_load(void)
{
    char p[560]; tokens_path(p, sizeof(p));
    FILE *f = fopen(p, "r");
    if (!f) return;
    char line[256];
    int n = 0;
    time_t now = time(NULL);
    while (fgets(line, sizeof(line), f) && n < MAX_TOKENS) {
        char tok[64] = "", user[32] = ""; int role = 0; long long lu = 0;
        if (sscanf(line, "%63s %d %lld %31s", tok, &role, &lu, user) < 3) continue;
        if (strlen(tok) != TOKEN_LEN) continue;
        if (now - (time_t)lu > (time_t)TOKEN_REMEMBER_SECS) continue;
        snprintf(g_tokens[n].tok,  sizeof(g_tokens[n].tok),  "%s", tok);
        snprintf(g_tokens[n].user, sizeof(g_tokens[n].user), "%s", user);
        g_tokens[n].role      = role;
        g_tokens[n].last_used = (time_t)lu;
        g_tokens[n].remember  = 1;
        n++;
    }
    fclose(f);
}

static void token_generate(char *out)
{
    static const char ch[] = "abcdefghijklmnopqrstuvwxyz0123456789";
    srand((unsigned)time(NULL) ^ (unsigned)getpid());
    for (int i = 0; i < TOKEN_LEN; i++)
        out[i] = ch[rand() % (int)(sizeof(ch)-1)];
    out[TOKEN_LEN] = '\0';
}

static int token_store(const char *tok, int role, const char *user, int remember)
{
    pthread_mutex_lock(&g_token_lock);
    time_t now = time(NULL);
    /* Expire old tokens and find a free slot */
    int slot = -1, oldest = 0;
    for (int i = 0; i < MAX_TOKENS; i++) {
        if (!g_tokens[i].tok[0] || (now - g_tokens[i].last_used) > token_ttl(&g_tokens[i]))
            { g_tokens[i].tok[0] = '\0'; if (slot < 0) slot = i; }
        else if (g_tokens[i].last_used < g_tokens[oldest].last_used)
            oldest = i;
    }
    /* Table full of live tokens → evict the least recently used one */
    if (slot < 0) slot = oldest;
    snprintf(g_tokens[slot].tok, sizeof(g_tokens[slot].tok), "%s", tok);
    g_tokens[slot].last_used = now;
    g_tokens[slot].role      = role;
    g_tokens[slot].remember  = remember ? 1 : 0;
    snprintf(g_tokens[slot].user, sizeof(g_tokens[slot].user), "%s", user ? user : "");
    if (remember) tokens_save_locked();
    pthread_mutex_unlock(&g_token_lock);
    return 0;
}

/* Account name behind a token ("" for legacy password logins). Returns 0 on
 * success, -1 for an invalid/expired token. */
static int token_user(const char *tok, char *out, size_t outsz)
{
    out[0] = '\0';
    if (!tok || !tok[0]) return -1;
    pthread_mutex_lock(&g_token_lock);
    time_t now = time(NULL);
    int ok = -1;
    for (int i = 0; i < MAX_TOKENS; i++) {
        if (g_tokens[i].tok[0] &&
            (now - g_tokens[i].last_used) <= token_ttl(&g_tokens[i]) &&
            strcmp(g_tokens[i].tok, tok) == 0)
            { snprintf(out, outsz, "%s", g_tokens[i].user); ok = 0; break; }
    }
    pthread_mutex_unlock(&g_token_lock);
    return ok;
}

/* 1 when any form of authentication is configured (passwords or accounts) */
static int auth_configured(void)
{
    return g_cfg.web_password[0] || g_cfg.web_view_password[0] || g_cfg.num_users > 0;
}

static int token_valid(const char *tok)
{
    if (!tok || !tok[0]) return 0;
    if (!g_cfg.web_password[0]) return 1; /* no password set → always valid */
    pthread_mutex_lock(&g_token_lock);
    time_t now = time(NULL);
    int ok = 0;
    for (int i = 0; i < MAX_TOKENS; i++) {
        if (g_tokens[i].tok[0] &&
            (now - g_tokens[i].last_used) <= token_ttl(&g_tokens[i]) &&
            strcmp(g_tokens[i].tok, tok) == 0)
            { ok = 1; g_tokens[i].last_used = now; break; } /* refresh on use */
    }
    pthread_mutex_unlock(&g_token_lock);
    return ok;
}

/* Role of a token: -1 = invalid/expired, else 0/1/2.
 * With no authentication configured at all everyone counts as admin
 * (same rule as token_valid). */
static int token_role(const char *tok)
{
    if (!auth_configured()) return 2;
    if (!tok || !tok[0]) return -1;
    pthread_mutex_lock(&g_token_lock);
    time_t now = time(NULL);
    int role = -1;
    for (int i = 0; i < MAX_TOKENS; i++) {
        if (g_tokens[i].tok[0] &&
            (now - g_tokens[i].last_used) <= token_ttl(&g_tokens[i]) &&
            strcmp(g_tokens[i].tok, tok) == 0)
            { role = g_tokens[i].role; g_tokens[i].last_used = now; break; }
    }
    pthread_mutex_unlock(&g_token_lock);
    return role;
}

/* Server log access: any valid login, or everyone when no auth is configured.
 * Does NOT refresh the token (the SSE log stream must not keep a session alive). */
static int log_access(const char *tok)
{
    if (!auth_configured()) return 1;
    char u[32];
    return token_user(tok, u, sizeof(u)) == 0;
}

/* ─── Account password hashing (SHA-256 crypt, $5$) ─────────────────────── */
static void user_hash_make(const char *pw, char *out, size_t outsz)
{
    static const char cs[] =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./";
    char salt[32];
    unsigned int seed = (unsigned int)(time(NULL) ^ getpid() ^ (uintptr_t)pw);
    int n = snprintf(salt, sizeof(salt), "$5$");
    for (int i = 0; i < 16; i++) {
        seed = seed * 1103515245u + 12345u;
        salt[n++] = cs[(seed >> 16) % (sizeof(cs) - 1)];
    }
    salt[n++] = '$'; salt[n] = '\0';
    const char *h = crypt(pw, salt);
    snprintf(out, outsz, "%s", h ? h : "");
}

static int user_check(const char *name, const char *pw)
{
    for (int i = 0; i < g_cfg.num_users; i++) {
        if (strcmp(g_cfg.users[i].name, name) != 0) continue;
        if (!g_cfg.users[i].hash[0]) return -1;
        const char *h = crypt(pw, g_cfg.users[i].hash);
        if (h && strcmp(h, g_cfg.users[i].hash) == 0)
            return g_cfg.users[i].role;
        return -1;
    }
    return -1;
}

static int user_find(const char *name)
{
    for (int i = 0; i < g_cfg.num_users; i++)
        if (strcmp(g_cfg.users[i].name, name) == 0) return i;
    return -1;
}

/* Random temporary password (unambiguous characters) */
static void temp_password(char *out, size_t outsz)
{
    static const char cs[] = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
    static unsigned int seed = 0;
    if (!seed) seed = (unsigned int)(time(NULL) ^ getpid());
    size_t n = outsz > 11 ? 10 : outsz - 1;
    for (size_t i = 0; i < n; i++) {
        seed = seed * 1103515245u + 12345u;
        out[i] = cs[(seed >> 16) % (sizeof(cs) - 1)];
    }
    out[n] = '\0';
}

/* ─── SMTP sending (curl) ────────────────────────────────────────────────── */
/* Replace single quotes so values can't break out of quoted shell args */
static void shq(const char *in, char *out, size_t outsz)
{
    size_t j = 0;
    for (; in && *in; in++) {
        size_t need = *in == '\'' ? 4 : 1;       /* ' becomes '\'' */
        if (j + need >= outsz) break;
        if (need == 4) memcpy(out + j, "'\\''", 4); else out[j] = *in;
        j += need;
    }
    out[j] = '\0';
}

/* Write RFC822 headers + the branded HTML template around `body_html`.
 * When a server URL is configured, a login/dashboard button is appended. */
static void smtp_write_html_mail(FILE *mf, const char *from, const char *to,
                                 const char *subject, const char *body_html)
{
    /* Sanitised copy of the base URL (no quotes/angle brackets in HTML attr) */
    char url[160] = "";
    if (g_cfg.web_base_url[0]) {
        size_t n = 0;
        for (const char *c = g_cfg.web_base_url; *c && n < sizeof(url) - 1; c++)
            if (*c != '"' && *c != '<' && *c != '>' && *c != '\'')
                url[n++] = *c;
        url[n] = '\0';
    }
    char linkblk[1024] = "";
    if (url[0])
        snprintf(linkblk, sizeof(linkblk),
            "<div style=\"margin:20px 0 4px\">"
            "<a href=\"%s\" style=\"display:inline-block;background:#3498db;"
            "color:#ffffff;text-decoration:none;padding:9px 22px;border-radius:6px;"
            "font-size:13px;font-weight:bold\">Open dashboard &amp; login</a></div>"
            "<div style=\"font-size:12px;color:#5a6a80\">"
            "Server: <a href=\"%s\" style=\"color:#3498db\">%s</a></div>",
            url, url, url);

    fprintf(mf,
        "From: N1MM Rotor Server <%s>\r\n"
        "To: %s\r\n"
        "Subject: %s\r\n"
        "MIME-Version: 1.0\r\n"
        "Content-Type: text/html; charset=utf-8\r\n\r\n"
        "<!DOCTYPE html><html><body style=\"margin:0;padding:0;background:#f0f2f5;"
        "font-family:'Segoe UI',Arial,sans-serif\">"
        "<div style=\"max-width:560px;margin:24px auto;background:#ffffff;"
        "border:1px solid #d0d8e8;border-radius:10px;overflow:hidden\">"
        "<div style=\"background:#1a1a2e;padding:16px 24px\">"
        "<span style=\"color:#ffffff;font-size:17px;font-weight:bold\">"
        "&#128225; N1MM Rotor Server</span></div>"
        "<div style=\"padding:22px 24px;color:#1a1a2e;font-size:14px;line-height:1.6\">"
        "<h2 style=\"margin:0 0 12px;font-size:16px;color:#1a1a2e\">%s</h2>"
        "%s"
        "%s"
        "</div>"
        "<div style=\"background:#f7f8fb;border-top:1px solid #e3e8f2;"
        "padding:10px 24px;color:#5a6a80;font-size:11px\">"
        "N1MM Rotor Server v" VERSION " &middot; PA5DJ &middot; 73!</div>"
        "</div></body></html>\r\n",
        from, to, subject, subject, body_html, linkblk);
}

/* Send one mail synchronously via curl's SMTP support. `body_html` is an
 * HTML fragment placed inside the branded template. Empty host/port/… fall
 * back to the stored SMTP config. Returns curl's exit code (0 = sent);
 * detail (curl output) is written into errbuf when given. */
static int web_smtp_send(const char *host, int port, const char *sec,
                         const char *user, const char *pass,
                         const char *from, const char *to,
                         const char *subject, const char *body,
                         char *errbuf, size_t errsz)
{
    char h[160], u[128], p2[128], f2[128];
    if (!host || !host[0]) host = g_cfg.smtp_host;
    if (port <= 0)         port = g_cfg.smtp_port > 0 ? g_cfg.smtp_port : 587;
    if (!sec  || !sec[0])  sec  = g_cfg.smtp_security[0] ? g_cfg.smtp_security : "starttls";
    if (!user) user = g_cfg.smtp_user;
    if (!pass || !pass[0]) pass = g_cfg.smtp_pass;
    if (!from || !from[0]) from = g_cfg.smtp_from[0] ? g_cfg.smtp_from : user;
    if (!host[0] || !to || !to[0] || !from || !from[0]) {
        if (errbuf) snprintf(errbuf, errsz, "SMTP host, from/user and recipient are required");
        return -1;
    }
    shq(host, h, sizeof(h)); shq(user, u, sizeof(u));
    shq(pass, p2, sizeof(p2)); shq(from, f2, sizeof(f2));

    char mpath[] = "/tmp/n1mm_mail_XXXXXX";
    int mfd = mkstemp(mpath);
    if (mfd < 0) { if (errbuf) snprintf(errbuf, errsz, "mkstemp failed"); return -1; }
    FILE *mf = fdopen(mfd, "w");
    if (!mf) { close(mfd); unlink(mpath); return -1; }
    smtp_write_html_mail(mf, from, to, subject, body);
    fclose(mf);

    const char *scheme = (!strcmp(sec, "ssl")) ? "smtps" : "smtp";
    const char *tlsopt = (!strcmp(sec, "starttls")) ? " --ssl-reqd" : "";
    char rcpts[512] = ""; int rl = 0;
    {
        char tb[192]; snprintf(tb, sizeof(tb), "%s", to);
        for (char *tok = strtok(tb, ","); tok; tok = strtok(NULL, ",")) {
            while (*tok == ' ') tok++;
            if (!*tok) continue;
            char sr[128]; shq(tok, sr, sizeof(sr));
            int w = snprintf(rcpts + rl, sizeof(rcpts) - rl, " --mail-rcpt '%s'", sr);
            if (w < 0 || rl + w >= (int)sizeof(rcpts)) break;
            rl += w;
        }
    }
    char auth[300] = "";
    if (u[0]) snprintf(auth, sizeof(auth), " --user '%s:%s'", u, p2);

    char cmd[2048];
    snprintf(cmd, sizeof(cmd),
             "curl -s --max-time 15 --url '%s://%s:%d'%s%s --mail-from '%s'%s"
             " --upload-file '%s' 2>&1; echo CURLEXIT:$?",
             scheme, h, port, tlsopt, auth, f2, rcpts, mpath);
    char out[512] = ""; int exitcode = -1;
    FILE *cp = popen(cmd, "r");
    if (cp) {
        size_t n = fread(out, 1, sizeof(out) - 1, cp);
        pclose(cp);
        out[n] = '\0';
        char *e = strstr(out, "CURLEXIT:");
        if (e) { exitcode = atoi(e + 9); *e = '\0'; }
    }
    unlink(mpath);
    if (exitcode != 0 && errbuf) snprintf(errbuf, errsz, "%s", out);
    return exitcode;
}

/* ─── SSE client list ────────────────────────────────────────────────────── */
/* tok = login token the client connected with ("" = anonymous); log lines
 * are only sent to clients whose token is (still) valid */
typedef struct { int fd; int active; char tok[TOKEN_LEN+1]; } SseClient;
static SseClient       g_sse[MAX_SSE_CLIENTS];
static pthread_mutex_t g_sse_lock = PTHREAD_MUTEX_INITIALIZER;

static void sse_add(int fd, const char *tok)
{
    /* Cap send() blocking time so one dead/slow client cannot stall all
     * broadcasts while g_sse_lock is held. 2 s is generous for LAN use. */
    struct timeval tv = {2, 0};
    setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));

    pthread_mutex_lock(&g_sse_lock);
    for (int i = 0; i < MAX_SSE_CLIENTS; i++) {
        if (!g_sse[i].active) {
            g_sse[i].fd = fd; g_sse[i].active = 1;
            snprintf(g_sse[i].tok, sizeof(g_sse[i].tok), "%s", tok ? tok : "");
            break;
        }
    }
    pthread_mutex_unlock(&g_sse_lock);
}

static void sse_remove(int fd)
{
    pthread_mutex_lock(&g_sse_lock);
    for (int i = 0; i < MAX_SSE_CLIENTS; i++)
        if (g_sse[i].active && g_sse[i].fd == fd)
            { g_sse[i].active = 0; break; }
    pthread_mutex_unlock(&g_sse_lock);
}

static void sse_broadcast(const char *event, const char *data)
{
    char buf[2048];
    int  len = snprintf(buf, sizeof(buf), "event: %s\ndata: %s\n\n", event, data);
    if (len <= 0 || len >= (int)sizeof(buf)) return;
    int is_log = !strcmp(event, "log");
    pthread_mutex_lock(&g_sse_lock);
    for (int i = 0; i < MAX_SSE_CLIENTS; i++) {
        if (g_sse[i].active) {
            if (is_log && !log_access(g_sse[i].tok)) continue;
            if (send(g_sse[i].fd, buf, (size_t)len, MSG_NOSIGNAL) < 0) {
                /* Never close() here: sse_client_thread owns the fd. A second
                 * close hits whatever got the same number meanwhile, such as
                 * the pipe from VOACAP. This makes its next send() fail. */
                shutdown(g_sse[i].fd, SHUT_RDWR);
                g_sse[i].active = 0;
            }
        }
    }
    pthread_mutex_unlock(&g_sse_lock);
}

/* ─── Config reader ──────────────────────────────────────────────────────── */
/* Escape a string for JSON output */
static void json_escape(const char *src, char *dst, size_t sz)
{
    size_t j = 0;
    for (size_t i = 0; src[i] && j+2 < sz; i++) {
        unsigned char c = (unsigned char)src[i];
        if      (c == '"')  { if (j+2<sz){dst[j++]='\\'; dst[j++]='"'; } }
        else if (c == '\\') { if (j+2<sz){dst[j++]='\\'; dst[j++]='\\'; } }
        else if (c < 0x20)  { /* skip control chars */ }
        else                { dst[j++] = src[i]; }
    }
    dst[j] = '\0';
}

static void cfg_defaults(void)
{
    memset(&g_cfg, 0, sizeof(g_cfg));
    g_cfg.cmd_port         = 12040;
    g_cfg.bcast_port       = 13010;
    g_cfg.bcast_port2      = 0;
    snprintf(g_cfg.bcast_addr, sizeof(g_cfg.bcast_addr), "255.255.255.255");
    g_cfg.idle_ms          = 1000;
    g_cfg.moving_ms        = 200;
    snprintf(g_cfg.logfile, sizeof(g_cfg.logfile), "/var/log/n1mm_rotor_server.log");
    g_cfg.wind_enabled     = 0;
    snprintf(g_cfg.wind_source, sizeof(g_cfg.wind_source), "openmeteo");
    g_cfg.wind_lat         = 52.4656;
    g_cfg.wind_lon         = 4.5314;
    g_cfg.wind_interval_min = 15;
    g_cfg.wind_serial_baud = 19200;
    g_cfg.wind_ecowitt_port = 49199;
    g_cfg.wind_ecowitt_fallback_min = 5;
    snprintf(g_cfg.wind_ecowitt_fwd_path, sizeof(g_cfg.wind_ecowitt_fwd_path), "/");
    g_cfg.wind_ecowitt_correction     = 100;
    g_cfg.storm_threshold_bft = 7;
    g_cfg.storm_sustain_min   = 5;
    g_cfg.storm_release_min   = 10;
    g_cfg.storm_interval_min  = 15;
    g_cfg.storm_block_manual  = 1;
    g_cfg.web_port             = 80;
    g_cfg.session_timeout_min  = 60;
    g_cfg.smtp_port            = 587;
    snprintf(g_cfg.smtp_security, sizeof(g_cfg.smtp_security), "starttls");
    g_cfg.smtp_ev_storm        = 1;
    g_cfg.smtp_ev_fallback     = 1;
    g_cfg.smtp_ev_rotor        = 1;
    g_cfg.smtp_ev_start        = 0;
    g_cfg.prop_enabled         = 0;
    g_cfg.prop_watts           = 100;
    snprintf(g_cfg.prop_mode,   sizeof(g_cfg.prop_mode),   "CW");
    snprintf(g_cfg.prop_server, sizeof(g_cfg.prop_server), "ohb.hamclock.app");
    g_cfg.perm_user_control      = 1;
    g_cfg.perm_user_storm        = 0;
    g_cfg.perm_mgr_storm_toggle  = 1;
    g_cfg.perm_mgr_rotors        = 1;
    g_cfg.perm_mgr_meteo         = 1;
    g_cfg.perm_mgr_storm_cfg     = 1;
    g_cfg.perm_mgr_storm_control = 1;
    g_cfg.perm_mgr_logclear      = 1;
    g_cfg.perm_mgr_power         = 0;
}

static void cfg_read(const char *path)
{
    snprintf(g_config_path, sizeof(g_config_path), "%s", path);
    cfg_defaults();

    FILE *f = fopen(path, "r");
    if (!f) return;
    char line[MAX_LINE];
    while (fgets(line, sizeof(line), f)) {
        int l = (int)strlen(line);
        while (l > 0 && (line[l-1]=='\n'||line[l-1]=='\r'||line[l-1]==' ')) line[--l]='\0';
        if (line[0]=='#' || line[0]=='\0') continue;
        char *eq = strchr(line, '='); if (!eq) continue;
        *eq = '\0';
        const char *k = line, *v = eq+1;
        if      (!strcmp(k,"cmd_port"))     g_cfg.cmd_port     = atoi(v);
        else if (!strcmp(k,"bcast_port"))   g_cfg.bcast_port   = atoi(v);
        else if (!strcmp(k,"bcast_port2"))  g_cfg.bcast_port2  = atoi(v);
        else if (!strcmp(k,"bcast_addr"))   snprintf(g_cfg.bcast_addr,  sizeof(g_cfg.bcast_addr),  "%s",v);
        else if (!strcmp(k,"idle_ms"))      g_cfg.idle_ms      = atoi(v);
        else if (!strcmp(k,"moving_ms"))    g_cfg.moving_ms    = atoi(v);
        else if (!strcmp(k,"logfile"))      snprintf(g_cfg.logfile,      sizeof(g_cfg.logfile),      "%s",v);
        else if (!strcmp(k,"wind_enabled")) g_cfg.wind_enabled = atoi(v);
        else if (!strcmp(k,"wind_source"))  snprintf(g_cfg.wind_source,  sizeof(g_cfg.wind_source),  "%s",v);
        else if (!strcmp(k,"wind_priority"))snprintf(g_cfg.wind_priority,sizeof(g_cfg.wind_priority),"%s",v);
        else if (!strcmp(k,"wind_lat"))     g_cfg.wind_lat     = atof(v);
        else if (!strcmp(k,"wind_lon"))     g_cfg.wind_lon     = atof(v);
        else if (!strcmp(k,"wind_interval_min"))   g_cfg.wind_interval_min  = atoi(v);
        else if (!strcmp(k,"wind_serial_device"))  snprintf(g_cfg.wind_serial_device, sizeof(g_cfg.wind_serial_device), "%s",v);
        else if (!strcmp(k,"wind_serial_baud"))    g_cfg.wind_serial_baud   = atoi(v);
        else if (!strcmp(k,"wind_udp_port"))       g_cfg.wind_udp_port      = atoi(v);
        else if (!strcmp(k,"wind_owm_apikey"))     snprintf(g_cfg.wind_owm_apikey,    sizeof(g_cfg.wind_owm_apikey),    "%s",v);
        else if (!strcmp(k,"wind_wapi_apikey"))    snprintf(g_cfg.wind_wapi_apikey,   sizeof(g_cfg.wind_wapi_apikey),   "%s",v);
        else if (!strcmp(k,"wind_ecowitt_port"))        g_cfg.wind_ecowitt_port      = atoi(v);
        else if (!strcmp(k,"wind_ecowitt_passkey"))     snprintf(g_cfg.wind_ecowitt_passkey,    sizeof(g_cfg.wind_ecowitt_passkey),    "%s",v);
        else if (!strcmp(k,"wind_ecowitt_fallback"))    snprintf(g_cfg.wind_ecowitt_fallback,   sizeof(g_cfg.wind_ecowitt_fallback),   "%s",v);
        else if (!strcmp(k,"wind_ecowitt_fallback_min"))g_cfg.wind_ecowitt_fallback_min = atoi(v);
        else if (!strcmp(k,"wind_ecowitt_fwd_host"))    snprintf(g_cfg.wind_ecowitt_fwd_host,   sizeof(g_cfg.wind_ecowitt_fwd_host),   "%s",v);
        else if (!strcmp(k,"wind_ecowitt_fwd_port"))    g_cfg.wind_ecowitt_fwd_port  = atoi(v);
        else if (!strcmp(k,"wind_ecowitt_fwd_path"))       snprintf(g_cfg.wind_ecowitt_fwd_path,   sizeof(g_cfg.wind_ecowitt_fwd_path),   "%s",v);
        else if (!strcmp(k,"wind_ecowitt_correction"))     g_cfg.wind_ecowitt_correction = atoi(v);
        else if (!strcmp(k,"wind_ecowitt_fwd_passkey")) snprintf(g_cfg.wind_ecowitt_fwd_passkey,sizeof(g_cfg.wind_ecowitt_fwd_passkey),"%s",v);
        else if (!strcmp(k,"storm_enabled"))        g_cfg.storm_enabled       = atoi(v);
        else if (!strcmp(k,"storm_threshold_bft"))  g_cfg.storm_threshold_bft = atoi(v);
        else if (!strcmp(k,"storm_sustain_min"))    g_cfg.storm_sustain_min   = atoi(v);
        else if (!strcmp(k,"storm_release_min"))    g_cfg.storm_release_min   = atoi(v);
        else if (!strcmp(k,"storm_interval_min"))   g_cfg.storm_interval_min  = atoi(v);
        else if (!strcmp(k,"storm_block_manual"))   g_cfg.storm_block_manual  = atoi(v);
        else if (!strcmp(k,"web_port"))             g_cfg.web_port            = atoi(v);
        else if (!strcmp(k,"session_timeout_min"))  g_cfg.session_timeout_min = atoi(v);
        else if (!strcmp(k,"web_password"))      snprintf(g_cfg.web_password,      sizeof(g_cfg.web_password),      "%s",v);
        else if (!strcmp(k,"web_view_password")) snprintf(g_cfg.web_view_password, sizeof(g_cfg.web_view_password), "%s",v);
        else if (!strcmp(k,"smtp_enabled"))     g_cfg.smtp_enabled = atoi(v);
        else if (!strcmp(k,"smtp_host"))        snprintf(g_cfg.smtp_host,     sizeof(g_cfg.smtp_host),     "%s",v);
        else if (!strcmp(k,"smtp_port"))        g_cfg.smtp_port = atoi(v);
        else if (!strcmp(k,"smtp_security"))    snprintf(g_cfg.smtp_security, sizeof(g_cfg.smtp_security), "%s",v);
        else if (!strcmp(k,"smtp_user"))        snprintf(g_cfg.smtp_user,     sizeof(g_cfg.smtp_user),     "%s",v);
        else if (!strcmp(k,"smtp_pass"))        snprintf(g_cfg.smtp_pass,     sizeof(g_cfg.smtp_pass),     "%s",v);
        else if (!strcmp(k,"smtp_from"))        snprintf(g_cfg.smtp_from,     sizeof(g_cfg.smtp_from),     "%s",v);
        else if (!strcmp(k,"smtp_to"))          snprintf(g_cfg.smtp_to,       sizeof(g_cfg.smtp_to),       "%s",v);
        else if (!strcmp(k,"web_base_url"))     snprintf(g_cfg.web_base_url,  sizeof(g_cfg.web_base_url),  "%s",v);
        else if (!strcmp(k,"prop_enabled"))     g_cfg.prop_enabled = atoi(v);
        else if (!strcmp(k,"prop_watts"))       g_cfg.prop_watts   = atoi(v);
        else if (!strcmp(k,"prop_mode"))        snprintf(g_cfg.prop_mode,   sizeof(g_cfg.prop_mode),   "%s",v);
        else if (!strcmp(k,"prop_server"))      snprintf(g_cfg.prop_server, sizeof(g_cfg.prop_server), "%s",v);
        else if (!strcmp(k,"smtp_ev_storm"))    g_cfg.smtp_ev_storm    = atoi(v);
        else if (!strcmp(k,"smtp_ev_fallback")) g_cfg.smtp_ev_fallback = atoi(v);
        else if (!strcmp(k,"smtp_ev_rotor"))    g_cfg.smtp_ev_rotor    = atoi(v);
        else if (!strcmp(k,"smtp_ev_start"))    g_cfg.smtp_ev_start    = atoi(v);
        else if (!strcmp(k,"num_users")) {
            g_cfg.num_users = atoi(v);
            if (g_cfg.num_users > MAX_WEB_USERS) g_cfg.num_users = MAX_WEB_USERS;
        }
        else if (!strncmp(k,"user",4) && isdigit((unsigned char)k[4])) {
            int idx = -1; char field[32];
            if (sscanf(k,"user%d_%31s",&idx,field)==2 && idx>=0 && idx<MAX_WEB_USERS) {
                if      (!strcmp(field,"name"))  snprintf(g_cfg.users[idx].name,  sizeof(g_cfg.users[idx].name),  "%s",v);
                else if (!strcmp(field,"hash"))  snprintf(g_cfg.users[idx].hash,  sizeof(g_cfg.users[idx].hash),  "%s",v);
                else if (!strcmp(field,"role"))  g_cfg.users[idx].role = atoi(v);
                else if (!strcmp(field,"email")) snprintf(g_cfg.users[idx].email, sizeof(g_cfg.users[idx].email), "%s",v);
                else if (!strcmp(field,"must_change")) g_cfg.users[idx].must_change = atoi(v);
            }
        }
        else if (!strcmp(k,"perm_user_control"))      g_cfg.perm_user_control      = atoi(v);
        else if (!strcmp(k,"perm_user_storm"))        g_cfg.perm_user_storm        = atoi(v);
        else if (!strcmp(k,"perm_mgr_storm_toggle"))  g_cfg.perm_mgr_storm_toggle  = atoi(v);
        else if (!strcmp(k,"perm_mgr_rotors"))        g_cfg.perm_mgr_rotors        = atoi(v);
        else if (!strcmp(k,"perm_mgr_meteo"))         g_cfg.perm_mgr_meteo         = atoi(v);
        else if (!strcmp(k,"perm_mgr_storm_cfg"))     g_cfg.perm_mgr_storm_cfg     = atoi(v);
        else if (!strcmp(k,"perm_mgr_settings")) {    /* legacy (pre-split) */
            g_cfg.perm_mgr_rotors = g_cfg.perm_mgr_meteo = g_cfg.perm_mgr_storm_cfg = atoi(v);
        }
        else if (!strcmp(k,"perm_mgr_storm_control")) g_cfg.perm_mgr_storm_control = atoi(v);
        else if (!strcmp(k,"perm_mgr_logclear"))      g_cfg.perm_mgr_logclear      = atoi(v);
        else if (!strcmp(k,"perm_mgr_power"))         g_cfg.perm_mgr_power         = atoi(v);
        else if (!strcmp(k,"num_rotors")) {
            g_cfg.num_rotors = atoi(v);
            if (g_cfg.num_rotors > MAX_ROTORS) g_cfg.num_rotors = MAX_ROTORS;
        } else {
            int idx = -1; char field[64];
            if (sscanf(k,"rotor%d_%63s",&idx,field)==2 && idx>=0 && idx<MAX_ROTORS) {
                WebRotorCfg *r = &g_cfg.rotors[idx];
                if      (!strcmp(field,"name"))     snprintf(r->name,     sizeof(r->name),     "%s",v);
                else if (!strcmp(field,"by_path"))  snprintf(r->by_path,  sizeof(r->by_path),  "%s",v);
                else if (!strcmp(field,"serial"))   snprintf(r->serial,   sizeof(r->serial),   "%s",v);
                else if (!strcmp(field,"protocol")) snprintf(r->protocol, sizeof(r->protocol), "%s",v);
                else if (!strcmp(field,"baud"))              r->baud              = atoi(v);
                else if (!strcmp(field,"offset"))            r->offset            = atoi(v);
                else if (!strcmp(field,"storm_enabled"))     r->storm_enabled     = atoi(v);
                else if (!strcmp(field,"storm_offset"))      r->storm_offset      = atoi(v);
                else if (!strcmp(field,"always_controllable")) r->always_controllable  = atoi(v);
                else if (!strcmp(field,"simulate"))            r->simulate             = atoi(v);
                else if (!strcmp(field,"return_timeout_min"))  r->return_timeout_min   = atoi(v);
                else if (!strcmp(field,"pos_lat"))             r->pos_lat              = atof(v);
                else if (!strcmp(field,"pos_lon"))             r->pos_lon              = atof(v);
                else if (!strcmp(field,"map_line_len_m"))      r->map_line_len_m       = atof(v);
                else if (!strcmp(field,"prop_band"))  snprintf(r->prop_band, sizeof(r->prop_band), "%s",v);
                else if (!strcmp(field,"bands"))      snprintf(r->bands, sizeof(r->bands), "%s",v);
            }
        }
    }
    fclose(f);
    /* Seed rotor state from config */
    pthread_mutex_lock(&g_state_lock);
    g_num_rotors = g_cfg.num_rotors;
    for (int i = 0; i < g_num_rotors; i++) {
        snprintf(g_rotors[i].name, sizeof(g_rotors[i].name), "%s", g_cfg.rotors[i].name);
        /* Simulate rotors start with has_data=1 at az=0 so compass shows immediately */
        g_rotors[i].has_data = g_cfg.rotors[i].simulate ? 1 : 0;
        if (!g_cfg.rotors[i].simulate) {
            g_rotors[i].current_az = 0;
            g_rotors[i].target_az  = 0;
        }
    }
    pthread_mutex_unlock(&g_state_lock);
}

/* Write full config file — same format as server */
static int cfg_write(void)
{
    FILE *f = fopen(g_config_path, "w");
    if (!f) return -1;
    fprintf(f, "# N1MM Rotor Server — server settings\n");
    fprintf(f, "cmd_port=%d\n",     g_cfg.cmd_port);
    fprintf(f, "bcast_port=%d\n",   g_cfg.bcast_port);
    fprintf(f, "bcast_port2=%d\n",  g_cfg.bcast_port2);
    fprintf(f, "bcast_addr=%s\n",   g_cfg.bcast_addr);
    fprintf(f, "idle_ms=%d\n",      g_cfg.idle_ms);
    fprintf(f, "moving_ms=%d\n",    g_cfg.moving_ms);
    fprintf(f, "logfile=%s\n\n",    g_cfg.logfile);
    fprintf(f, "# Wind monitor\n");
    fprintf(f, "wind_enabled=%d\n",         g_cfg.wind_enabled);
    fprintf(f, "wind_source=%s\n",          g_cfg.wind_source[0] ? g_cfg.wind_source : "openmeteo");
    fprintf(f, "wind_priority=%s\n",        g_cfg.wind_priority);
    fprintf(f, "wind_lat=%.6f\n",           g_cfg.wind_lat);
    fprintf(f, "wind_lon=%.6f\n",           g_cfg.wind_lon);
    fprintf(f, "wind_interval_min=%d\n",    g_cfg.wind_interval_min);
    fprintf(f, "wind_serial_device=%s\n",   g_cfg.wind_serial_device);
    fprintf(f, "wind_serial_baud=%d\n",     g_cfg.wind_serial_baud);
    fprintf(f, "wind_udp_port=%d\n",        g_cfg.wind_udp_port);
    fprintf(f, "wind_owm_apikey=%s\n",      g_cfg.wind_owm_apikey);
    fprintf(f, "wind_wapi_apikey=%s\n",     g_cfg.wind_wapi_apikey);
    fprintf(f, "wind_ecowitt_port=%d\n",         g_cfg.wind_ecowitt_port);
    fprintf(f, "wind_ecowitt_passkey=%s\n",      g_cfg.wind_ecowitt_passkey);
    fprintf(f, "wind_ecowitt_fallback=%s\n",     g_cfg.wind_ecowitt_fallback);
    fprintf(f, "wind_ecowitt_fallback_min=%d\n", g_cfg.wind_ecowitt_fallback_min);
    fprintf(f, "wind_ecowitt_fwd_host=%s\n",     g_cfg.wind_ecowitt_fwd_host);
    fprintf(f, "wind_ecowitt_fwd_port=%d\n",     g_cfg.wind_ecowitt_fwd_port);
    fprintf(f, "wind_ecowitt_fwd_path=%s\n",       g_cfg.wind_ecowitt_fwd_path);
    fprintf(f, "wind_ecowitt_correction=%d\n",     g_cfg.wind_ecowitt_correction);
    fprintf(f, "wind_ecowitt_fwd_passkey=%s\n\n",g_cfg.wind_ecowitt_fwd_passkey);
    fprintf(f, "# Storm mode\n");
    fprintf(f, "storm_enabled=%d\n",        g_cfg.storm_enabled);
    fprintf(f, "storm_threshold_bft=%d\n",  g_cfg.storm_threshold_bft);
    fprintf(f, "storm_sustain_min=%d\n",    g_cfg.storm_sustain_min);
    fprintf(f, "storm_release_min=%d\n",    g_cfg.storm_release_min);
    fprintf(f, "storm_interval_min=%d\n",   g_cfg.storm_interval_min);
    fprintf(f, "storm_block_manual=%d\n\n", g_cfg.storm_block_manual);
    fprintf(f, "# Web interface\n");
    fprintf(f, "web_enabled=1\n");
    fprintf(f, "web_port=%d\n",             g_cfg.web_port);
    fprintf(f, "session_timeout_min=%d\n",  g_cfg.session_timeout_min);
    fprintf(f, "web_password=%s\n",        g_cfg.web_password);
    fprintf(f, "web_view_password=%s\n\n", g_cfg.web_view_password);
    fprintf(f, "# SMTP mail notifications\n");
    fprintf(f, "smtp_enabled=%d\n",   g_cfg.smtp_enabled);
    fprintf(f, "smtp_host=%s\n",      g_cfg.smtp_host);
    fprintf(f, "smtp_port=%d\n",      g_cfg.smtp_port > 0 ? g_cfg.smtp_port : 587);
    fprintf(f, "smtp_security=%s\n",  g_cfg.smtp_security[0] ? g_cfg.smtp_security : "starttls");
    fprintf(f, "smtp_user=%s\n",      g_cfg.smtp_user);
    fprintf(f, "smtp_pass=%s\n",      g_cfg.smtp_pass);
    fprintf(f, "smtp_from=%s\n",      g_cfg.smtp_from);
    fprintf(f, "smtp_to=%s\n",        g_cfg.smtp_to);
    fprintf(f, "web_base_url=%s\n",   g_cfg.web_base_url);
    fprintf(f, "prop_enabled=%d\n",   g_cfg.prop_enabled);
    fprintf(f, "prop_watts=%d\n",     g_cfg.prop_watts);
    fprintf(f, "prop_mode=%s\n",      g_cfg.prop_mode[0] ? g_cfg.prop_mode : "CW");
    fprintf(f, "prop_server=%s\n",    g_cfg.prop_server[0] ? g_cfg.prop_server : "ohb.hamclock.app");
    fprintf(f, "smtp_ev_storm=%d\n",    g_cfg.smtp_ev_storm);
    fprintf(f, "smtp_ev_fallback=%d\n", g_cfg.smtp_ev_fallback);
    fprintf(f, "smtp_ev_rotor=%d\n",    g_cfg.smtp_ev_rotor);
    fprintf(f, "smtp_ev_start=%d\n\n",  g_cfg.smtp_ev_start);
    fprintf(f, "# Web accounts (role: 0=user 1=manager 2=admin)\n");
    fprintf(f, "num_users=%d\n", g_cfg.num_users);
    for (int i = 0; i < g_cfg.num_users; i++) {
        fprintf(f, "user%d_name=%s\n",  i, g_cfg.users[i].name);
        fprintf(f, "user%d_hash=%s\n",  i, g_cfg.users[i].hash);
        fprintf(f, "user%d_role=%d\n",  i, g_cfg.users[i].role);
        fprintf(f, "user%d_email=%s\n", i, g_cfg.users[i].email);
        fprintf(f, "user%d_must_change=%d\n", i, g_cfg.users[i].must_change);
    }
    fprintf(f, "\n# Role permissions\n");
    fprintf(f, "perm_user_control=%d\n",      g_cfg.perm_user_control);
    fprintf(f, "perm_user_storm=%d\n",        g_cfg.perm_user_storm);
    fprintf(f, "perm_mgr_storm_toggle=%d\n",  g_cfg.perm_mgr_storm_toggle);
    fprintf(f, "perm_mgr_rotors=%d\n",        g_cfg.perm_mgr_rotors);
    fprintf(f, "perm_mgr_meteo=%d\n",         g_cfg.perm_mgr_meteo);
    fprintf(f, "perm_mgr_storm_cfg=%d\n",     g_cfg.perm_mgr_storm_cfg);
    fprintf(f, "perm_mgr_storm_control=%d\n", g_cfg.perm_mgr_storm_control);
    fprintf(f, "perm_mgr_logclear=%d\n",      g_cfg.perm_mgr_logclear);
    fprintf(f, "perm_mgr_power=%d\n",         g_cfg.perm_mgr_power);
    fprintf(f, "\n# Rotors\n");
    fprintf(f, "num_rotors=%d\n\n", g_cfg.num_rotors);
    for (int i = 0; i < g_cfg.num_rotors; i++) {
        WebRotorCfg *r = &g_cfg.rotors[i];
        fprintf(f, "rotor%d_name=%s\n",             i, r->name);
        fprintf(f, "rotor%d_by_path=%s\n",           i, r->by_path);
        fprintf(f, "rotor%d_serial=%s\n",            i, r->serial);
        fprintf(f, "rotor%d_protocol=%s\n",          i, r->protocol[0] ? r->protocol : "YAESU");
        fprintf(f, "rotor%d_baud=%d\n",              i, r->baud > 0 ? r->baud : 9600);
        fprintf(f, "rotor%d_offset=%d\n",            i, r->offset);
        fprintf(f, "rotor%d_storm_enabled=%d\n",     i, r->storm_enabled);
        fprintf(f, "rotor%d_storm_offset=%d\n",      i, r->storm_offset);
        fprintf(f, "rotor%d_always_controllable=%d\n",    i, r->always_controllable);
        fprintf(f, "rotor%d_return_timeout_min=%d\n",    i, r->return_timeout_min);
        fprintf(f, "rotor%d_simulate=%d\n",             i, r->simulate);
        fprintf(f, "rotor%d_pos_lat=%.6f\n",             i, r->pos_lat);
        fprintf(f, "rotor%d_pos_lon=%.6f\n",             i, r->pos_lon);
        fprintf(f, "rotor%d_prop_band=%s\n",             i, r->prop_band);
        fprintf(f, "rotor%d_bands=%s\n",                 i, r->bands);
        fprintf(f, "rotor%d_map_line_len_m=%.2f\n\n",    i, r->map_line_len_m);
    }
    fclose(f);
    return 0;
}

/* Serialize full config to JSON */
static int config_to_json(char *buf, size_t sz)
{
    int len = 0;
    char esc[512];
#define JS(key,val)     do { json_escape(val,esc,sizeof(esc)); len+=snprintf(buf+len,sz-len,"\"%s\":\"%s\",",key,esc); } while(0)
#define JI(key,val)     len+=snprintf(buf+len,sz-len,"\"%s\":%d,",key,val)
#define JF(key,val)     len+=snprintf(buf+len,sz-len,"\"%s\":%.6f,",key,val)

    len += snprintf(buf+len, sz-len, "{");
    JI("cmd_port",      g_cfg.cmd_port);
    JI("bcast_port",    g_cfg.bcast_port);
    JI("bcast_port2",   g_cfg.bcast_port2);
    JS("bcast_addr",    g_cfg.bcast_addr);
    JI("idle_ms",       g_cfg.idle_ms);
    JI("moving_ms",     g_cfg.moving_ms);
    JS("logfile",       g_cfg.logfile);
    JI("wind_enabled",  g_cfg.wind_enabled);
    JS("wind_source",   g_cfg.wind_source);
    JS("wind_priority", g_cfg.wind_priority);
    JF("wind_lat",      g_cfg.wind_lat);
    JF("wind_lon",      g_cfg.wind_lon);
    JI("wind_interval_min",        g_cfg.wind_interval_min);
    JS("wind_serial_device",       g_cfg.wind_serial_device);
    JI("wind_serial_baud",         g_cfg.wind_serial_baud);
    JI("wind_udp_port",            g_cfg.wind_udp_port);
    JS("wind_owm_apikey",          g_cfg.wind_owm_apikey);
    JS("wind_wapi_apikey",         g_cfg.wind_wapi_apikey);
    JI("wind_ecowitt_port",        g_cfg.wind_ecowitt_port);
    JS("wind_ecowitt_passkey",     g_cfg.wind_ecowitt_passkey);
    JS("wind_ecowitt_fallback",    g_cfg.wind_ecowitt_fallback);
    JI("wind_ecowitt_fallback_min",g_cfg.wind_ecowitt_fallback_min);
    JS("wind_ecowitt_fwd_host",    g_cfg.wind_ecowitt_fwd_host);
    JI("wind_ecowitt_fwd_port",    g_cfg.wind_ecowitt_fwd_port);
    JS("wind_ecowitt_fwd_path",    g_cfg.wind_ecowitt_fwd_path);
    JI("wind_ecowitt_correction",  g_cfg.wind_ecowitt_correction);
    JS("wind_ecowitt_fwd_passkey", g_cfg.wind_ecowitt_fwd_passkey);
    JI("storm_enabled",        g_cfg.storm_enabled);
    JI("storm_threshold_bft",  g_cfg.storm_threshold_bft);
    JI("storm_sustain_min",    g_cfg.storm_sustain_min);
    JI("storm_release_min",    g_cfg.storm_release_min);
    JI("storm_interval_min",   g_cfg.storm_interval_min);
    JI("storm_block_manual",   g_cfg.storm_block_manual);
    JI("web_port",             g_cfg.web_port);
    JI("session_timeout_min",  g_cfg.session_timeout_min);
    /* Never send actual passwords to client — send set/not-set flags only */
    JI("web_password_set",      g_cfg.web_password[0]      ? 1 : 0);
    JI("web_view_password_set", g_cfg.web_view_password[0] ? 1 : 0);
    /* SMTP (password itself never sent) */
    JI("smtp_enabled",   g_cfg.smtp_enabled);
    JS("smtp_host",      g_cfg.smtp_host);
    JI("smtp_port",      g_cfg.smtp_port > 0 ? g_cfg.smtp_port : 587);
    JS("smtp_security",  g_cfg.smtp_security[0] ? g_cfg.smtp_security : "starttls");
    JS("smtp_user",      g_cfg.smtp_user);
    JI("smtp_pass_set",  g_cfg.smtp_pass[0] ? 1 : 0);
    JS("smtp_from",      g_cfg.smtp_from);
    JS("smtp_to",        g_cfg.smtp_to);
    JS("web_base_url",   g_cfg.web_base_url);
    JI("prop_enabled",   g_cfg.prop_enabled);
    JI("prop_watts",     g_cfg.prop_watts);
    JS("prop_mode",      g_cfg.prop_mode);
    JS("prop_server",    g_cfg.prop_server);
    JI("smtp_ev_storm",    g_cfg.smtp_ev_storm);
    JI("smtp_ev_fallback", g_cfg.smtp_ev_fallback);
    JI("smtp_ev_rotor",    g_cfg.smtp_ev_rotor);
    JI("smtp_ev_start",    g_cfg.smtp_ev_start);
    JI("perm_user_control",      g_cfg.perm_user_control);
    JI("perm_user_storm",        g_cfg.perm_user_storm);
    JI("perm_mgr_storm_toggle",  g_cfg.perm_mgr_storm_toggle);
    JI("perm_mgr_rotors",        g_cfg.perm_mgr_rotors);
    JI("perm_mgr_meteo",         g_cfg.perm_mgr_meteo);
    JI("perm_mgr_storm_cfg",     g_cfg.perm_mgr_storm_cfg);
    JI("perm_mgr_storm_control", g_cfg.perm_mgr_storm_control);
    JI("perm_mgr_logclear",      g_cfg.perm_mgr_logclear);
    JI("perm_mgr_power",         g_cfg.perm_mgr_power);
    JI("num_rotors",           g_cfg.num_rotors);
    /* Rotors array */
    len += snprintf(buf+len, sz-len, "\"rotors\":[");
    for (int i = 0; i < g_cfg.num_rotors && len < (int)sz-200; i++) {
        WebRotorCfg *r = &g_cfg.rotors[i];
        if (i) len += snprintf(buf+len, sz-len, ",");
        char ename[80], ebp[512], eprot[24];
        json_escape(r->name,    ename, sizeof(ename));
        json_escape(r->by_path, ebp,   sizeof(ebp));
        json_escape(r->protocol[0] ? r->protocol : "YAESU", eprot, sizeof(eprot));
        char epb[136], ebd[200];
        json_escape(r->prop_band, epb, sizeof(epb));
        json_escape(r->bands,     ebd, sizeof(ebd));
        len += snprintf(buf+len, sz-len,
            "{\"name\":\"%s\",\"by_path\":\"%s\",\"protocol\":\"%s\","
            "\"baud\":%d,\"offset\":%d,\"storm_enabled\":%d,"
            "\"storm_offset\":%d,\"always_controllable\":%d,\"simulate\":%d,\"return_timeout_min\":%d,"
            "\"pos_lat\":%.6f,\"pos_lon\":%.6f,\"map_line_len_m\":%.2f,\"prop_band\":\"%s\",\"bands\":\"%s\"}",
            ename, ebp, eprot,
            r->baud > 0 ? r->baud : 9600, r->offset,
            r->storm_enabled, r->storm_offset, r->always_controllable, r->simulate, r->return_timeout_min,
            r->pos_lat, r->pos_lon, r->map_line_len_m, epb, ebd);
    }
    /* Accounts: names + roles only — never the hashes */
    len += snprintf(buf+len, sz-len, "],\"users\":[");
    for (int i = 0; i < g_cfg.num_users && len < (int)sz-120; i++) {
        char ename[80];
        json_escape(g_cfg.users[i].name, ename, sizeof(ename));
        len += snprintf(buf+len, sz-len, "%s{\"name\":\"%s\",\"role\":%d}",
                        i ? "," : "", ename, g_cfg.users[i].role);
    }
    len += snprintf(buf+len, sz-len, "]}");
#undef JS
#undef JI
#undef JF
    return len;
}

/* Parse config from JSON body (POST /api/config) */
static void json_to_config(const char *json, WebConfig *c)
{
    char s[256];
    double d;
#define GS(key,dst,sz) if(json_field_s(json,key,s,sizeof(s))==0) snprintf(dst,sz,"%s",s)
#define GI(key,dst)    do { d=json_field_d(json,key); if(!JISNAN(d)) dst=(int)d; } while(0)
#define GF(key,dst)    do { d=json_field_d(json,key); if(!JISNAN(d)) dst=d; } while(0)

    GI("cmd_port",       c->cmd_port);
    GI("bcast_port2",    c->bcast_port2);
    GS("bcast_addr",     c->bcast_addr,  sizeof(c->bcast_addr));
    GI("idle_ms",        c->idle_ms);
    GI("moving_ms",      c->moving_ms);
    GS("logfile",        c->logfile,     sizeof(c->logfile));
    GI("wind_enabled",   c->wind_enabled);
    GS("wind_source",    c->wind_source, sizeof(c->wind_source));
    GS("wind_priority",  c->wind_priority, sizeof(c->wind_priority));
    GF("wind_lat",       c->wind_lat);
    GF("wind_lon",       c->wind_lon);
    GI("wind_interval_min",        c->wind_interval_min);
    GS("wind_serial_device",       c->wind_serial_device,      sizeof(c->wind_serial_device));
    GI("wind_serial_baud",         c->wind_serial_baud);
    GI("wind_udp_port",            c->wind_udp_port);
    GS("wind_owm_apikey",          c->wind_owm_apikey,         sizeof(c->wind_owm_apikey));
    GS("wind_wapi_apikey",         c->wind_wapi_apikey,        sizeof(c->wind_wapi_apikey));
    GI("wind_ecowitt_port",        c->wind_ecowitt_port);
    GS("wind_ecowitt_passkey",     c->wind_ecowitt_passkey,    sizeof(c->wind_ecowitt_passkey));
    GS("wind_ecowitt_fallback",    c->wind_ecowitt_fallback,   sizeof(c->wind_ecowitt_fallback));
    GI("wind_ecowitt_fallback_min",c->wind_ecowitt_fallback_min);
    GI("smtp_enabled",   c->smtp_enabled);
    GS("smtp_host",      c->smtp_host,     sizeof(c->smtp_host));
    GI("smtp_port",      c->smtp_port);
    GS("smtp_security",  c->smtp_security, sizeof(c->smtp_security));
    GS("smtp_user",      c->smtp_user,     sizeof(c->smtp_user));
    /* smtp_pass: only overwrite when a non-empty value is posted */
    { char sp[96]; if (json_field_s(json,"smtp_pass",sp,sizeof(sp))==0 && sp[0])
        snprintf(c->smtp_pass, sizeof(c->smtp_pass), "%s", sp); }
    GS("smtp_from",      c->smtp_from,     sizeof(c->smtp_from));
    GS("smtp_to",        c->smtp_to,       sizeof(c->smtp_to));
    GS("web_base_url",   c->web_base_url,  sizeof(c->web_base_url));
    GI("prop_enabled",   c->prop_enabled);
    GI("prop_watts",     c->prop_watts);
    GS("prop_mode",      c->prop_mode,     sizeof(c->prop_mode));
    GS("prop_server",    c->prop_server,   sizeof(c->prop_server));
    GI("smtp_ev_storm",    c->smtp_ev_storm);
    GI("smtp_ev_fallback", c->smtp_ev_fallback);
    GI("smtp_ev_rotor",    c->smtp_ev_rotor);
    GI("smtp_ev_start",    c->smtp_ev_start);
    GI("perm_user_control",      c->perm_user_control);
    GI("perm_user_storm",        c->perm_user_storm);
    GI("perm_mgr_storm_toggle",  c->perm_mgr_storm_toggle);
    GI("perm_mgr_rotors",        c->perm_mgr_rotors);
    GI("perm_mgr_meteo",         c->perm_mgr_meteo);
    GI("perm_mgr_storm_cfg",     c->perm_mgr_storm_cfg);
    GI("perm_mgr_storm_control", c->perm_mgr_storm_control);
    GI("perm_mgr_logclear",      c->perm_mgr_logclear);
    GI("perm_mgr_power",         c->perm_mgr_power);
    GS("wind_ecowitt_fwd_host",    c->wind_ecowitt_fwd_host,   sizeof(c->wind_ecowitt_fwd_host));
    GI("wind_ecowitt_fwd_port",    c->wind_ecowitt_fwd_port);
    GS("wind_ecowitt_fwd_path",    c->wind_ecowitt_fwd_path,   sizeof(c->wind_ecowitt_fwd_path));
    GI("wind_ecowitt_correction",  c->wind_ecowitt_correction);
    GS("wind_ecowitt_fwd_passkey", c->wind_ecowitt_fwd_passkey,sizeof(c->wind_ecowitt_fwd_passkey));
    GI("storm_threshold_bft",  c->storm_threshold_bft);
    GI("storm_sustain_min",    c->storm_sustain_min);
    GI("storm_release_min",    c->storm_release_min);
    GI("storm_interval_min",   c->storm_interval_min);
    GI("storm_block_manual",   c->storm_block_manual);
    GI("web_port",             c->web_port);
    GI("session_timeout_min",  c->session_timeout_min);
    /* Only overwrite password fields if a non-empty value was sent */
    { char pw[64]="";
      if (json_field_s(json,"web_password",     pw,sizeof(pw))==0 && pw[0])
          snprintf(c->web_password,      sizeof(c->web_password),      "%s",pw); }
    { char pw[64]="";
      if (json_field_s(json,"web_view_password",pw,sizeof(pw))==0 && pw[0])
          snprintf(c->web_view_password, sizeof(c->web_view_password), "%s",pw); }
    /* Allow explicitly clearing a password by sending "__clear__" */
    { char pw[64]="";
      if (json_field_s(json,"web_password",     pw,sizeof(pw))==0 && !strcmp(pw,"__clear__"))
          c->web_password[0]      = '\0'; }
    { char pw[64]="";
      if (json_field_s(json,"web_view_password",pw,sizeof(pw))==0 && !strcmp(pw,"__clear__"))
          c->web_view_password[0] = '\0'; }

    /* Parse rotors array */
    const char *arr = strstr(json, "\"rotors\":[");
    if (arr) {
        arr = strchr(arr, '[') + 1;
        int ri = 0;
        while (*arr && *arr != ']' && ri < MAX_ROTORS) {
            const char *ob = strchr(arr, '{');
            if (!ob) break;
            /* Find matching } */
            int depth = 0; const char *oe = ob;
            while (*oe) { if (*oe=='{') depth++; else if (*oe=='}') { depth--; if (depth==0) break; } oe++; }
            /* Parse rotor object */
            size_t objlen = (size_t)(oe - ob + 1) + 1;
            char *obj = malloc(objlen);
            if (obj) {
                memcpy(obj, ob, objlen-1); obj[objlen-1]='\0';
                WebRotorCfg *r = &c->rotors[ri];
                memset(r, 0, sizeof(*r));
                json_field_s(obj,"name",    r->name,     sizeof(r->name));
                json_field_s(obj,"by_path", r->by_path,  sizeof(r->by_path));
                json_field_s(obj,"protocol",r->protocol, sizeof(r->protocol));
                d=json_field_d(obj,"baud");            if(!JISNAN(d)) r->baud=(int)d;
                d=json_field_d(obj,"offset");          if(!JISNAN(d)) r->offset=(int)d;
                d=json_field_d(obj,"storm_enabled");   if(!JISNAN(d)) r->storm_enabled=(int)d;
                d=json_field_d(obj,"storm_offset");    if(!JISNAN(d)) r->storm_offset=(int)d;
                d=json_field_d(obj,"always_controllable"); if(!JISNAN(d)) r->always_controllable=(int)d;
                d=json_field_d(obj,"simulate");            if(!JISNAN(d)) r->simulate=(int)d;
                d=json_field_d(obj,"return_timeout_min");  if(!JISNAN(d)) r->return_timeout_min=(int)d;
                d=json_field_d(obj,"pos_lat");              if(!JISNAN(d)) r->pos_lat=d;
                d=json_field_d(obj,"pos_lon");              if(!JISNAN(d)) r->pos_lon=d;
                d=json_field_d(obj,"map_line_len_m");       if(!JISNAN(d)) r->map_line_len_m=d;
                json_field_s(obj,"prop_band", r->prop_band, sizeof(r->prop_band));
                json_field_s(obj,"bands",     r->bands,     sizeof(r->bands));
                free(obj);
                ri++;
            }
            arr = oe + 1;
        }
        c->num_rotors = ri;
    }
#undef GS
#undef GI
#undef GF
}

/* List serial devices — universal across Linux platforms.
 *
 * Returns all entries from /dev/serial/by-path/ without deduplication so that
 * config-stored paths (which may include usbv2 variants) always match exactly.
 * Falls back to /dev/ttyUSB* and /dev/ttyACM* if by-path is unavailable.
 */
#define LS_MAX 64
typedef struct { char name[256]; char tty[260]; int prio; } LsEntry;

/* Add entry; deduplicate by tty. Lower prio wins; on tie, shorter name wins. */
static void ls_add(LsEntry *list, int *n, const char *name, const char *tty, int prio)
{
    for (int i = 0; i < *n; i++) {
        if (strcmp(list[i].tty, tty) == 0) {
            if (prio < list[i].prio ||
                (prio == list[i].prio && strlen(name) < strlen(list[i].name))) {
                snprintf(list[i].name, sizeof(list[i].name), "%s", name);
                list[i].prio = prio;
            }
            return;
        }
    }
    if (*n >= LS_MAX) return;
    snprintf(list[*n].name, sizeof(list[*n].name), "%s", name);
    snprintf(list[*n].tty,  sizeof(list[*n].tty),  "%.63s", tty);
    list[*n].prio = prio;
    (*n)++;
}

static int list_serial_devices(char *buf, size_t sz)
{
    LsEntry list[LS_MAX];
    int n = 0;

    /* Scan /dev/serial/by-path — deduplicate by resolved tty device.
     * Two symlinks pointing to the same ttyUSBx (e.g. usb and usbv2 variants)
     * are collapsed; the shorter name wins. */
    DIR *dp = opendir("/dev/serial/by-path");
    if (dp) {
        struct dirent *de;
        while ((de = readdir(dp)) != NULL && n < LS_MAX) {
            if (de->d_name[0] == '.') continue;
            char full[512];
            snprintf(full, sizeof(full), "/dev/serial/by-path/%s", de->d_name);
            char target[256] = "";
            ssize_t rl = readlink(full, target, sizeof(target)-1);
            if (rl > 0) {
                target[rl] = '\0';
                const char *base = strrchr(target, '/');
                base = base ? base+1 : target;
                if (strncmp(base, "tty", 3) == 0) {
                    ls_add(list, &n, de->d_name, base, 0);
                    continue;
                }
            }
            /* readlink failed — add unconditionally */
            ls_add(list, &n, de->d_name, de->d_name, 0);
        }
        closedir(dp);
    }

    /* Fallback: ttyUSB* and ttyACM* in /dev — only if by-path gave nothing */
    if (n == 0) {
        DIR *d = opendir("/dev");
        if (d) {
            struct dirent *de;
            while ((de = readdir(d)) != NULL && n < LS_MAX) {
                if (strncmp(de->d_name, "ttyUSB", 6) != 0 &&
                    strncmp(de->d_name, "ttyACM", 6) != 0) continue;
                ls_add(list, &n, de->d_name, de->d_name, 2);
            }
            closedir(d);
        }
    }

    /* Sort alphabetically by name for consistent display */
    for (int i = 0; i < n-1; i++)
        for (int j = i+1; j < n; j++)
            if (strcmp(list[i].name, list[j].name) > 0) {
                LsEntry tmp = list[i]; list[i] = list[j]; list[j] = tmp;
            }

    int len = 0;
    len += snprintf(buf+len, sz-len, "[");
    for (int i = 0; i < n; i++) {
        if (i) len += snprintf(buf+len, sz-len, ",");
        char ename[512]; json_escape(list[i].name, ename, sizeof(ename));
        len += snprintf(buf+len, sz-len, "\"%s\"", ename);
    }
    len += snprintf(buf+len, sz-len, "]");
    return len;
}

/* ─── Unix socket → server thread ───────────────────────────────────────── */
static void parse_wind_line(const char *line)
{
    /* WIND @ dir/bft/gust/storm/fetch/correcting/timer/fallback */
    if (strncmp(line,"WIND @ ",7)) return;
    const char *p = line+7;
    double dir=0,gust=0; int bft=0,storm=0,corr=0,timer=0,fb=0;
    long long fetch=0;
    sscanf(p,"%lf/%d/%lf/%d/%lld/%d/%d/%d",&dir,&bft,&gust,&storm,&fetch,&corr,&timer,&fb);
    pthread_mutex_lock(&g_state_lock);
    g_wind.dir         = dir;
    g_wind.bft         = bft;
    g_wind.gust        = gust;
    g_wind.storm_active = storm;
    g_wind.correcting  = corr;
    g_wind.timer_secs  = timer;
    g_wind.fallback    = fb;
    g_wind.fetch_time  = (time_t)fetch;
    g_wind.has_data    = 1;
    /* Record history every ~60 s */
    time_t now = time(NULL);
    int last = (g_wind_hist_head + WIND_HIST_MAX - 1) % WIND_HIST_MAX;
    if (g_wind_hist_count == 0 || (now - g_wind_hist[last].ts) >= 60) {
        g_wind_hist[g_wind_hist_head] = (WindHist){now, dir, bft, gust};
        g_wind_hist_head = (g_wind_hist_head+1) % WIND_HIST_MAX;
        if (g_wind_hist_count < WIND_HIST_MAX) g_wind_hist_count++;
    }
    pthread_mutex_unlock(&g_state_lock);
}

static void parse_meteo_line(const char *line)
{
    /* METEO @ key=val key=val ... */
    if (strncmp(line,"METEO @ ",8)) return;
    const char *p = line+8;
    pthread_mutex_lock(&g_state_lock);
    /* Reset to NaN then fill what's present */
    g_wind.temp_c = g_wind.feels_like_c = g_wind.humidity_pct =
    g_wind.baro_hpa = g_wind.precip_mm = g_wind.uv_index = g_wind.solar_wm2 =
        (double)__builtin_nan("");
    while (p && *p) {
        while (*p == ' ') p++;
        char key[32]; double val;
        if (sscanf(p, "%31[^=]=%lf", key, &val) == 2) {
            if (!strcmp(key,"temp"))    g_wind.temp_c       = val;
            else if (!strcmp(key,"feels"))  g_wind.feels_like_c = val;
            else if (!strcmp(key,"hum"))    g_wind.humidity_pct = val;
            else if (!strcmp(key,"baro"))   g_wind.baro_hpa     = val;
            else if (!strcmp(key,"precip")) g_wind.precip_mm    = val;
            else if (!strcmp(key,"uv"))     g_wind.uv_index     = val;
            else if (!strcmp(key,"solar"))  g_wind.solar_wm2    = val;
        }
        p = strchr(p, ' ');
    }
    pthread_mutex_unlock(&g_state_lock);
}

static void parse_rotor_line(const char *line)
{
    /* "NAME @ az_times_10 / target_times_10 | last_goto_unix"
     * Target and last_goto parts are optional for backward compat. */
    const char *at = strstr(line, " @ ");
    if (!at) return;
    char name[64]; int head, tgt_head = -1;
    size_t nlen = (size_t)(at - line);
    if (nlen >= sizeof(name)) return;
    memcpy(name, line, nlen); name[nlen] = '\0';
    /* Try to parse az and optional target */
    int n = sscanf(at+3, "%d / %d", &head, &tgt_head);
    if (n < 1) return;
    double az  = head / 10.0;
    double tgt = (n >= 2 && tgt_head >= 0) ? tgt_head / 10.0 : -1.0;
    /* Parse optional | last_goto_unix */
    long long last_goto = 0;
    const char *pipe = strstr(at+3, " | ");
    if (pipe) sscanf(pipe+3, "%lld", &last_goto);
    pthread_mutex_lock(&g_state_lock);
    for (int i = 0; i < g_num_rotors; i++) {
        if (!strcmp(g_rotors[i].name, name)) {
            int was_moving = g_rotors[i].moving;
            g_rotors[i].current_az = az;
            g_rotors[i].has_data   = 1;
            g_rotors[i].last_rx    = time(NULL);
            if (last_goto > 0) g_rotors[i].last_manual_goto = (time_t)last_goto;
            /* Update target from broadcast — catches N1MM GOTO and server simulate */
            if (tgt >= 0.0) g_rotors[i].target_az = tgt;
            if (fabs(az - g_rotors[i].target_az) < 2.0)
                g_rotors[i].moving = 0;
            else if (tgt >= 0.0 && fabs(tgt - az) > 2.0)
                g_rotors[i].moving = 1;
            if (g_rotors[i].moving != was_moving || !g_rotors[i].moving) {
                /* trigger SSE push below */
            }
            break;
        }
    }
    pthread_mutex_unlock(&g_state_lock);
}

/* Build SSE JSON for all rotors */
static void sse_push_rotors(void)
{
    char buf[2048]; int len = 0;
    pthread_mutex_lock(&g_state_lock);
    len += snprintf(buf+len, sizeof(buf)-len, "[");
    for (int i = 0; i < g_num_rotors; i++) {
        if (i) len += snprintf(buf+len, sizeof(buf)-len, ",");
        len += snprintf(buf+len, sizeof(buf)-len,
            "{\"name\":\"%s\",\"az\":%.1f,\"target\":%.1f,\"moving\":%d,\"has_data\":%d,\"storm_active\":%d,\"last_goto\":%lld}",
            g_rotors[i].name, g_rotors[i].current_az, g_rotors[i].target_az,
            g_rotors[i].moving, g_rotors[i].has_data, g_rotors[i].storm_active,
            (long long)g_rotors[i].last_manual_goto);
    }
    len += snprintf(buf+len, sizeof(buf)-len, "]");
    pthread_mutex_unlock(&g_state_lock);
    sse_broadcast("rotors", buf);
}

static void sse_push_wind(void)
{
    char buf[512]; int len = 0;
    pthread_mutex_lock(&g_state_lock);
    WindState w = g_wind;
    pthread_mutex_unlock(&g_state_lock);
    if (!w.has_data) return;
    len += snprintf(buf+len, sizeof(buf)-len,
        "{\"dir\":%.1f,\"bft\":%d,\"gust\":%.1f"
        ",\"storm\":%d,\"correcting\":%d,\"timer\":%d,\"fallback\":%d"
        ",\"fetch\":%lld",
        w.dir, w.bft, w.gust,
        w.storm_active, w.correcting, w.timer_secs, w.fallback,
        (long long)w.fetch_time);
    /* optional fields */
    if (!JISNAN(w.temp_c))       len += snprintf(buf+len,sizeof(buf)-len,",\"temp\":%.1f",       w.temp_c);
    if (!JISNAN(w.feels_like_c)) len += snprintf(buf+len,sizeof(buf)-len,",\"feels\":%.1f",      w.feels_like_c);
    if (!JISNAN(w.humidity_pct)) len += snprintf(buf+len,sizeof(buf)-len,",\"hum\":%.0f",        w.humidity_pct);
    if (!JISNAN(w.baro_hpa))     len += snprintf(buf+len,sizeof(buf)-len,",\"baro\":%.1f",       w.baro_hpa);
    if (!JISNAN(w.precip_mm))    len += snprintf(buf+len,sizeof(buf)-len,",\"precip\":%.1f",     w.precip_mm);
    if (!JISNAN(w.uv_index))     len += snprintf(buf+len,sizeof(buf)-len,",\"uv\":%.0f",         w.uv_index);
    if (!JISNAN(w.solar_wm2))    len += snprintf(buf+len,sizeof(buf)-len,",\"solar\":%.0f",      w.solar_wm2);
    len += snprintf(buf+len, sizeof(buf)-len, "}");
    sse_broadcast("wind", buf);
}

static void sse_push_hist(void)
{
    char buf[8192]; int len = 0;
    pthread_mutex_lock(&g_state_lock);
    int cnt = g_wind_hist_count;
    int head = g_wind_hist_head;
    WindHist hist[WIND_HIST_MAX];
    memcpy(hist, g_wind_hist, sizeof(hist));
    pthread_mutex_unlock(&g_state_lock);
    len += snprintf(buf+len, sizeof(buf)-len, "[");
    int start = (head - cnt + WIND_HIST_MAX) % WIND_HIST_MAX;
    for (int i = 0; i < cnt; i++) {
        int idx = (start + i) % WIND_HIST_MAX;
        if (i) len += snprintf(buf+len, sizeof(buf)-len, ",");
        len += snprintf(buf+len, sizeof(buf)-len,
            "{\"ts\":%lld,\"dir\":%.1f,\"bft\":%d,\"gust\":%.1f}",
            (long long)hist[idx].ts, hist[idx].dir, hist[idx].bft, hist[idx].gust);
        if (len > (int)sizeof(buf) - 100) break;
    }
    len += snprintf(buf+len, sizeof(buf)-len, "]");
    sse_broadcast("hist", buf);
}

/* ─── Staleness / SSE-tick thread ───────────────────────────────────────
 * Checks for stale non-simulated rotors and pushes SSE updates.
 * Simulated rotors are moved by n1mm_rotor_server; their positions
 * arrive via the Unix socket and are forwarded to SSE clients directly.
 * ─────────────────────────────────────────────────────────────────────── */
#define WEB_SIM_INTERVAL_MS  200     /* ms between ticks             */

#define ROTOR_STALE_S 8   /* seconds without broadcast → show NO DATA */

static void *sim_thread(void *arg)
{
    (void)arg;
    while (g_running) {
        usleep(WEB_SIM_INTERVAL_MS * 1000);
        int any = 0;
        time_t now = time(NULL);
        pthread_mutex_lock(&g_state_lock);

        /* Staleness check for non-simulated rotors */
        for (int i = 0; i < g_num_rotors; i++) {
            if (g_cfg.rotors[i].simulate) continue;
            RotorState *r = &g_rotors[i];
            if (r->has_data && r->last_rx > 0 &&
                (now - r->last_rx) > ROTOR_STALE_S) {
                r->has_data = 0;
                r->moving   = 0;
                any = 1;
            }
        }

        /* Simulated rotors are moved by the server; no interpolation here. */
        pthread_mutex_unlock(&g_state_lock);
        if (any) sse_push_rotors();
    }
    return NULL;
}

/* ─── Persistent wind/meteo history (wind_hist.dat) ─────────────────────── */

/* Parse one CSV line: ts,dir,bft,gust,temp,feels,hum,baro,precip,uv,solar */
static int hist_csv_parse(const char *line,
    long long *ts, double *dir, int *bft, double *gust,
    double *temp, double *feels, double *hum, double *baro,
    double *precip, double *uv, double *solar)
{
    *temp = *feels = *hum = *baro = *precip = *uv = *solar =
        (double)__builtin_nan("");
    char buf[256];
    size_t l = strlen(line);
    if (l >= sizeof(buf)) return -1;
    memcpy(buf, line, l+1);
    while (l > 0 && (buf[l-1]=='\n'||buf[l-1]=='\r')) buf[--l]='\0';
    char *f[11]; int n = 0, fcount;
    char *p = buf;
    while (n < 11) {
        f[n++] = p;
        char *c = strchr(p, ',');
        if (!c) break;
        *c = '\0'; p = c+1;
    }
    fcount = n;
    if (fcount < 4 || !f[0][0]) return -1;
    *ts   = atoll(f[0]);
    *dir  = atof(f[1]);
    *bft  = atoi(f[2]);
    *gust = atof(f[3]);
    if (fcount > 4  && f[4][0])  *temp   = atof(f[4]);
    if (fcount > 5  && f[5][0])  *feels  = atof(f[5]);
    if (fcount > 6  && f[6][0])  *hum    = atof(f[6]);
    if (fcount > 7  && f[7][0])  *baro   = atof(f[7]);
    if (fcount > 8  && f[8][0])  *precip = atof(f[8]);
    if (fcount > 9  && f[9][0])  *uv     = atof(f[9]);
    if (fcount > 10 && f[10][0]) *solar  = atof(f[10]);
    return 0;
}

/* Remove records older than WIND_HIST_DAT_HOURS (rewrites file) */
static void hist_dat_compact(void)
{
    time_t cutoff = time(NULL) - ((time_t)WIND_HIST_DAT_HOURS * 3600);
    char tmp[300];
    snprintf(tmp, sizeof(tmp), "%s.tmp", WIND_HIST_DAT);
    FILE *in = fopen(WIND_HIST_DAT, "r");
    if (!in) return;
    FILE *out = fopen(tmp, "w");
    if (!out) { fclose(in); return; }
    char line[256];
    while (fgets(line, sizeof(line), in)) {
        long long ts = atoll(line);
        if (ts >= (long long)cutoff) fputs(line, out);
    }
    fclose(in); fclose(out);
    rename(tmp, WIND_HIST_DAT);
}

/* Append one record to wind_hist.dat (throttled to WIND_HIST_DAT_INTVL_S) */
static void hist_dat_write(void)
{
    time_t now = time(NULL);
    if (now - g_hist_dat_last < WIND_HIST_DAT_INTVL_S) return;
    g_hist_dat_last = now;

    pthread_mutex_lock(&g_state_lock);
    WindState w = g_wind;
    pthread_mutex_unlock(&g_state_lock);
    if (!w.has_data) return;

    FILE *f = fopen(WIND_HIST_DAT, "a");
    if (!f) return;

    char t[16],fe[16],h[16],b[16],pr[16],uv[16],so[16];
#define HFMT1(buf,v) do{if(JISNAN(v))buf[0]='\0';else snprintf(buf,sizeof(buf),"%.1f",v);}while(0)
#define HFMT0(buf,v) do{if(JISNAN(v))buf[0]='\0';else snprintf(buf,sizeof(buf),"%.0f",v);}while(0)
    HFMT1(t,  w.temp_c);       HFMT1(fe, w.feels_like_c);
    HFMT0(h,  w.humidity_pct); HFMT1(b,  w.baro_hpa);
    HFMT1(pr, w.precip_mm);    HFMT0(uv, w.uv_index); HFMT0(so, w.solar_wm2);
#undef HFMT1
#undef HFMT0

    fprintf(f, "%lld,%.1f,%d,%.1f,%s,%s,%s,%s,%s,%s,%s\n",
        (long long)now, w.dir, w.bft, w.gust, t, fe, h, b, pr, uv, so);
    fclose(f);

    /* Compact every 12 writes (~1 h) to keep file within 48 h window */
    if (++g_hist_dat_count % 12 == 0) hist_dat_compact();
}

/* GET /api/hist-meteo — return last 48 h from wind_hist.dat as JSON */
static void api_hist_meteo(int fd)
{
    time_t cutoff = time(NULL) - ((time_t)WIND_HIST_DAT_HOURS * 3600);
    FILE *f = fopen(WIND_HIST_DAT, "r");
    if (!f) {
        dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                    "Content-Length: 2\r\nAccess-Control-Allow-Origin: *\r\n\r\n[]");
        return;
    }

    /* 192 KB — ample for 576 entries × ~250 bytes */
    size_t bufsz = 196608;
    char *buf = malloc(bufsz);
    if (!buf) { fclose(f);
        dprintf(fd,"HTTP/1.1 500\r\nContent-Length: 0\r\n\r\n"); return; }

    int len = 0, first = 1;
    len += snprintf(buf+len, bufsz-len, "[");

    char line[256];
    while (fgets(line, sizeof(line), f) && len < (int)bufsz - 512) {
        long long ts; double dir,gust,temp,feels,hum,baro,precip,uv,solar; int bft;
        if (hist_csv_parse(line,&ts,&dir,&bft,&gust,
                           &temp,&feels,&hum,&baro,&precip,&uv,&solar) < 0) continue;
        if (ts < (long long)cutoff) continue;
        if (!first) len += snprintf(buf+len, bufsz-len, ",");
        first = 0;
        len += snprintf(buf+len, bufsz-len,
            "{\"ts\":%lld,\"dir\":%.1f,\"bft\":%d,\"gust\":%.1f",
            ts, dir, bft, gust);
        if (!JISNAN(temp))   len += snprintf(buf+len,bufsz-len,",\"temp\":%.1f",   temp);
        if (!JISNAN(feels))  len += snprintf(buf+len,bufsz-len,",\"feels\":%.1f",  feels);
        if (!JISNAN(hum))    len += snprintf(buf+len,bufsz-len,",\"hum\":%.0f",    hum);
        if (!JISNAN(baro))   len += snprintf(buf+len,bufsz-len,",\"baro\":%.1f",   baro);
        if (!JISNAN(precip)) len += snprintf(buf+len,bufsz-len,",\"precip\":%.1f", precip);
        if (!JISNAN(uv))     len += snprintf(buf+len,bufsz-len,",\"uv\":%.0f",     uv);
        if (!JISNAN(solar))  len += snprintf(buf+len,bufsz-len,",\"solar\":%.0f",  solar);
        len += snprintf(buf+len, bufsz-len, "}");
    }
    fclose(f);
    len += snprintf(buf+len, bufsz-len, "]");

    dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n", len);
    send(fd, buf, (size_t)len, MSG_NOSIGNAL);
    free(buf);
}

/* Connection to n1mm_rotor_server: since when it is up / down */
static volatile int    g_srv_up    = 0;
static volatile time_t g_srv_since = 0;

static void *unix_rx_thread(void *arg)
{
    (void)arg;
    while (g_running) {
        int fd = socket(AF_UNIX, SOCK_STREAM, 0);
        if (fd < 0) { sleep(2); continue; }
        struct sockaddr_un sa; memset(&sa,0,sizeof(sa));
        sa.sun_family = AF_UNIX;
        snprintf(sa.sun_path, sizeof(sa.sun_path), "%s", GUI_SOCK_PATH);
        if (connect(fd,(struct sockaddr *)&sa,sizeof(sa)) < 0) {
            close(fd); sleep(2); continue;
        }
        g_srv_since = time(NULL); g_srv_up = 1;
        /* Request immediate wind data */
        send(fd, "WIND?\n", 6, MSG_NOSIGNAL);

        char buf[4096]; int pos = 0;
        while (g_running) {
            int n = (int)recv(fd, buf+pos, sizeof(buf)-pos-1, 0);
            if (n <= 0) break;
            pos += n; buf[pos] = '\0';
            char *nl;
            while ((nl = strchr(buf, '\n')) != NULL) {
                *nl = '\0';
                char *line = buf;
                if (!strncmp(line,"WIND @ ",7)) {
                    parse_wind_line(line);
                    sse_push_wind();
                    sse_push_rotors();
                    hist_dat_write();
                } else if (!strncmp(line,"METEO @ ",8)) {
                    parse_meteo_line(line);
                    /* wind SSE will be pushed on next WIND line */
                } else if (strstr(line," @ ")) {
                    parse_rotor_line(line);
                    sse_push_rotors();
                }
                int rem = (int)(buf+pos - (nl+1));
                memmove(buf, nl+1, (size_t)rem);
                pos = rem; buf[pos] = '\0';
            }
            if (pos >= (int)sizeof(buf)-1) pos = 0; /* overflow guard */
        }
        close(fd);
        g_srv_since = time(NULL); g_srv_up = 0;
        /* Mark all non-simulated rotors as stale — server connection lost */
        pthread_mutex_lock(&g_state_lock);
        for (int i = 0; i < g_num_rotors; i++) {
            if (!g_cfg.rotors[i].simulate) {
                g_rotors[i].has_data = 0;
                g_rotors[i].moving   = 0;
            }
        }
        pthread_mutex_unlock(&g_state_lock);
        sse_push_rotors();
        sleep(2);
    }
    return NULL;
}

/* ─── UDP command senders ────────────────────────────────────────────────── */
static void udp_send_local(const char *msg)
{
    int s = socket(AF_INET, SOCK_DGRAM, 0);
    if (s < 0) return;
    struct sockaddr_in dst; memset(&dst,0,sizeof(dst));
    dst.sin_family = AF_INET;
    dst.sin_port   = htons((uint16_t)g_cfg.cmd_port);
    dst.sin_addr.s_addr = inet_addr("127.0.0.1");
    sendto(s, msg, strlen(msg), 0, (struct sockaddr *)&dst, sizeof(dst));
    close(s);
}

static void send_goto(const char *rotor_name, double az, int admin)
{
    /* <admin>1</admin> lets the rotor server bypass the storm GOTO block —
     * only added for commands authorised with the admin password. */
    char xml[256];
    snprintf(xml, sizeof(xml),
        "<N1MMRotor><rotor>%s</rotor><goazi>%.1f</goazi><offset>0</offset>%s</N1MMRotor>",
        rotor_name, az, admin ? "<admin>1</admin>" : "");
    udp_send_local(xml);
}

static void send_stop(const char *rotor_name)
{
    char xml[256];
    snprintf(xml, sizeof(xml),
        "<N1MMRotor><rotor>%s</rotor><stop>1</stop></N1MMRotor>",
        rotor_name);
    udp_send_local(xml);
}

static void send_storm(int on)
{
    udp_send_local(on ? "STORM ON" : "STORM OFF");
}

/* ─── Minimal HTTP server ────────────────────────────────────────────────── */

/* Read token from Authorization header or ?token= query string */
static const char *http_bearer(const char *req)
{
    static char tok[TOKEN_LEN+1];
    /* Try Authorization: Bearer header first */
    const char *p = strstr(req, "Authorization: Bearer ");
    if (p) {
        p += strlen("Authorization: Bearer ");
        int i = 0;
        while (*p && *p != '\r' && *p != '\n' && i < TOKEN_LEN)
            tok[i++] = *p++;
        tok[i] = '\0';
        return tok;
    }
    /* Fall back to ?token=<tok> query string (used by EventSource) */
    p = strstr(req, "?token=");
    if (!p) p = strstr(req, "&token=");
    if (p) {
        p += 7;
        int i = 0;
        while (*p && *p != ' ' && *p != '&' && *p != '\r' && *p != '\n' && i < TOKEN_LEN)
            tok[i++] = *p++;
        tok[i] = '\0';
        return tok;
    }
    tok[0] = '\0'; return tok;
}

/* Read POST body */
static const char *http_body(const char *req)
{
    const char *p = strstr(req, "\r\n\r\n");
    return p ? p+4 : NULL;
}


/* Serve a file from WWW_DIR */
static void serve_file(int fd, const char *path)
{
    char full[512]; snprintf(full,sizeof(full),"%s%s",WWW_DIR,path);
    /* Prevent path traversal */
    if (strstr(path,"..")) { dprintf(fd,"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n"); return; }
    FILE *f = fopen(full,"rb");
    if (!f) { dprintf(fd,"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n"); return; }
    fseek(f,0,SEEK_END); long sz = ftell(f); rewind(f);
    const char *ct = "application/octet-stream";
    if (strstr(path,".html")) ct="text/html; charset=utf-8";
    else if (strstr(path,".css"))  ct="text/css";
    else if (strstr(path,".js"))   ct="application/javascript";
    else if (strstr(path,".svg"))  ct="image/svg+xml";
    else if (strstr(path,".png"))  ct="image/png";
    else if (strstr(path,".webmanifest")) ct="application/manifest+json";
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: %s\r\nContent-Length: %ld\r\n"
               "Cache-Control: no-cache\r\n\r\n",ct,sz);
    char fbuf[4096]; size_t nr;
    while ((nr = fread(fbuf,1,sizeof(fbuf),f)) > 0)
        send(fd,fbuf,nr,MSG_NOSIGNAL);
    fclose(f);
}

/* GET /api/status → JSON */
/* GET /api/rotors — public: rotor names + the bands each antenna covers, so
 * clients can follow N1MM's band (Windows client: RadioInfo on UDP 12060).
 * "bands" = rotorN_bands; "prop_band" = the VOACAP overlay bands, which a
 * client uses when bands is empty (and the rotor name after that). */
static void api_rotors(int fd)
{
    char buf[8192]; int len = 0;
    len += snprintf(buf + len, sizeof(buf) - len, "{\"rotors\":[");
    for (int i = 0; i < g_cfg.num_rotors && len < (int)sizeof(buf) - 400; i++) {
        const WebRotorCfg *r = &g_cfg.rotors[i];
        char en[160], eb[200], ep[136];
        json_escape(r->name, en, sizeof(en));
        json_escape(r->bands, eb, sizeof(eb));
        json_escape(r->prop_band, ep, sizeof(ep));
        len += snprintf(buf + len, sizeof(buf) - len,
                        "%s{\"name\":\"%s\",\"bands\":\"%s\",\"prop_band\":\"%s\"}",
                        i ? "," : "", en, eb, ep);
    }
    len += snprintf(buf + len, sizeof(buf) - len, "]}");
    dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                "Access-Control-Allow-Origin: *\r\nCache-Control: no-cache\r\n"
                "Content-Length: %d\r\n\r\n", len);
    send(fd, buf, (size_t)len, MSG_NOSIGNAL);
}

static void api_status(int fd)
{
    char buf[4096]; int len = 0;
    pthread_mutex_lock(&g_state_lock);
    WindState w = g_wind;
    len += snprintf(buf+len,sizeof(buf)-len,
        "{\"rotors\":[");
    for (int i = 0; i < g_num_rotors; i++) {
        if (i) len+=snprintf(buf+len,sizeof(buf)-len,",");
        len+=snprintf(buf+len,sizeof(buf)-len,
            "{\"name\":\"%s\",\"az\":%.1f,\"target\":%.1f,\"moving\":%d,\"has_data\":%d}",
            g_rotors[i].name,g_rotors[i].current_az,g_rotors[i].target_az,
            g_rotors[i].moving,g_rotors[i].has_data);
    }
    len+=snprintf(buf+len,sizeof(buf)-len,"],\"wind\":");
    if (w.has_data) {
        len+=snprintf(buf+len,sizeof(buf)-len,
            "{\"dir\":%.1f,\"bft\":%d,\"gust\":%.1f"
            ",\"storm\":%d,\"correcting\":%d,\"timer\":%d",
            w.dir,w.bft,w.gust,w.storm_active,w.correcting,w.timer_secs);
        if (!JISNAN(w.temp_c))       len+=snprintf(buf+len,sizeof(buf)-len,",\"temp\":%.1f",w.temp_c);
        if (!JISNAN(w.feels_like_c)) len+=snprintf(buf+len,sizeof(buf)-len,",\"feels\":%.1f",w.feels_like_c);
        if (!JISNAN(w.humidity_pct)) len+=snprintf(buf+len,sizeof(buf)-len,",\"hum\":%.0f",w.humidity_pct);
        if (!JISNAN(w.baro_hpa))     len+=snprintf(buf+len,sizeof(buf)-len,",\"baro\":%.1f",w.baro_hpa);
        if (!JISNAN(w.precip_mm))    len+=snprintf(buf+len,sizeof(buf)-len,",\"precip\":%.1f",w.precip_mm);
        if (!JISNAN(w.uv_index))     len+=snprintf(buf+len,sizeof(buf)-len,",\"uv\":%.0f",w.uv_index);
        if (!JISNAN(w.solar_wm2))    len+=snprintf(buf+len,sizeof(buf)-len,",\"solar\":%.0f",w.solar_wm2);
        len+=snprintf(buf+len,sizeof(buf)-len,"}");
    } else {
        len+=snprintf(buf+len,sizeof(buf)-len,"null");
    }
    len+=snprintf(buf+len,sizeof(buf)-len,
                  ",\"auth_required\":%s,\"control_required\":%s"
                  ",\"accounts\":%d,\"version\":\"%s\",\"author\":\"PA5DJ\"}",
                  (g_cfg.web_password[0] || g_cfg.num_users > 0) ? "true":"false",
                  auth_configured() ? "true":"false",
                  g_cfg.num_users,
                  VERSION);
    pthread_mutex_unlock(&g_state_lock);
    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
        "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n%s",
        len, buf);
}

/* GET /api/hist → wind history JSON */
static void api_hist(int fd)
{
    char buf[16384]; int len = 0;
    pthread_mutex_lock(&g_state_lock);
    int cnt = g_wind_hist_count, head = g_wind_hist_head;
    WindHist hist[WIND_HIST_MAX];
    memcpy(hist,g_wind_hist,sizeof(hist));
    pthread_mutex_unlock(&g_state_lock);
    len+=snprintf(buf+len,sizeof(buf)-len,"[");
    int start=(head-cnt+WIND_HIST_MAX)%WIND_HIST_MAX;
    for (int i=0;i<cnt;i++) {
        int idx=(start+i)%WIND_HIST_MAX;
        if (i) len+=snprintf(buf+len,sizeof(buf)-len,",");
        len+=snprintf(buf+len,sizeof(buf)-len,
            "{\"ts\":%lld,\"dir\":%.1f,\"bft\":%d,\"gust\":%.1f}",
            (long long)hist[idx].ts,hist[idx].dir,hist[idx].bft,hist[idx].gust);
        if (len>(int)sizeof(buf)-100) break;
    }
    len+=snprintf(buf+len,sizeof(buf)-len,"]");
    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
        "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n%s",
        len,buf);
}

/* POST /api/login
 * Body: {"username":"..","password":".."} — username empty/absent = legacy
 * password-only login (admin password → role 2, control password → role 0).
 * Returns token + role (0=user 1=manager 2=admin); "operator" kept for
 * backward compatibility (role == 2). */
static int login_role(const char *user, const char *pw)
{
    if (user[0]) return user_check(user, pw);      /* account login */
    /* Legacy password-only login */
    if (g_cfg.web_password[0]      && !strcmp(pw, g_cfg.web_password))      return 2;
    if (g_cfg.web_view_password[0] && !strcmp(pw, g_cfg.web_view_password)) return 0;
    return -1;
}

static void api_login(int fd, const char *body)
{
    if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
    char user[32] = ""; char pw[64] = "";
    json_field_s(body,"username",user,sizeof(user));
    json_field_s(body,"password",pw,sizeof(pw));

    int role = -1;
    int must_change = 0;

    if (!auth_configured()) {
        role = 2;                                  /* no auth configured → admin */
        user[0] = '\0';
    } else {
        role = login_role(user, pw);
        if (role < 0) {
            /* Passwords with a quote or backslash set before v2.18.2 */
            char raw[64] = "";
            json_field_raw(body, "password", raw, sizeof(raw));
            if (strcmp(raw, pw)) role = login_role(user, raw);
        }
        int idx = role >= 0 && user[0] ? user_find(user) : -1;
        if (idx >= 0) must_change = g_cfg.users[idx].must_change;
    }

    if (role >= 0) {
        double rd = json_field_d(body, "remember");
        int remember = (!JISNAN(rd) && rd >= 1) ? 1 : 0;
        char tok[TOKEN_LEN+1]; token_generate(tok); token_store(tok, role, user, remember);
        char resp[200];
        int l = snprintf(resp, sizeof(resp),
                         "{\"token\":\"%s\",\"role\":%d,\"operator\":%d,\"must_change\":%d}",
                         tok, role, role >= 2 ? 1 : 0, must_change);
        dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: %d\r\n\r\n%s",l,resp);
    } else {
        const char *resp="{\"error\":\"wrong credentials\"}";
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(resp),resp);
    }
}

/* ─── Accounts API (admin only) ──────────────────────────────────────────── */
/* GET  /api/users → [{"name","role","email","must_change"},...]
 * POST /api/users {action, name, email?, role?, password?}
 *   "add":    with "password" the account is created with it, ready to log
 *             in (first-run setup and the manual option in the Accounts
 *             tab). Otherwise a generated temporary password is mailed to
 *             the e-mail address and the user must change it at first
 *             login; when mailing is off/failed the temp password is
 *             returned once in the response ("temp_pw") so the admin can
 *             hand it over.
 *   "reset":  new temporary password (same mail/return rules as add).
 *   "update": change role and/or e-mail (an "email" key present in the
 *             body always applies, so an empty value clears the address),
 *             and set the password directly when given.
 *   "delete": remove the account. */
static void api_users(int fd, const char *req, int is_post)
{
    if (token_role(http_bearer(req)) < 2) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    char extra[256] = "";   /* extra JSON fields for the response */
    if (is_post) {
        const char *body = http_body(req);
        if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
        char action[16]="", name[32]="", pw[64]="", email[64]="";
        json_field_s(body,"action",action,sizeof(action));
        json_field_s(body,"name",  name,  sizeof(name));
        json_field_s(body,"password",pw,  sizeof(pw));
        json_field_s(body,"email", email, sizeof(email));
        double rd = json_field_d(body,"role");
        int role = JISNAN(rd) ? 0 : (int)rd;
        if (role < 0) role = 0;
        if (role > 2) role = 2;

        int idx = user_find(name);
        int ok = 0;

        if ((!strcmp(action,"add") && name[0] && idx < 0 &&
             g_cfg.num_users < MAX_WEB_USERS) ||
            (!strcmp(action,"reset") && idx >= 0)) {
            int adding = (idx < 0);
            if (adding) {
                idx = g_cfg.num_users++;
                memset(&g_cfg.users[idx], 0, sizeof(g_cfg.users[idx]));
                snprintf(g_cfg.users[idx].name, sizeof(g_cfg.users[idx].name), "%s", name);
                snprintf(g_cfg.users[idx].email, sizeof(g_cfg.users[idx].email), "%s", email);
                g_cfg.users[idx].role = role;
                /* Accounts replace the legacy passwords: once an admin
                 * account exists, the old passwords are retired. */
                if (role >= 2 && (g_cfg.web_password[0] || g_cfg.web_view_password[0])) {
                    g_cfg.web_password[0]      = '\0';
                    g_cfg.web_view_password[0] = '\0';
                }
            }
            /* Explicit password given (first-run setup): use it as-is */
            if (adding && pw[0]) {
                user_hash_make(pw, g_cfg.users[idx].hash, sizeof(g_cfg.users[idx].hash));
                g_cfg.users[idx].must_change = 0;
                cfg_write();
                goto respond;
            }
            /* Temporary password; the user must change it at first login */
            char tpw[12];
            temp_password(tpw, sizeof(tpw));
            user_hash_make(tpw, g_cfg.users[idx].hash, sizeof(g_cfg.users[idx].hash));
            g_cfg.users[idx].must_change = 1;

            int mailed = 0;
            if (g_cfg.smtp_enabled && g_cfg.users[idx].email[0]) {
                char mbody[1024];
                snprintf(mbody, sizeof(mbody),
                    "<p>Hello <b>%s</b>,</p>"
                    "<p>%s on the N1MM Rotor Server.</p>"
                    "<div style=\"background:#f0f2f5;border:1px solid #d0d8e8;"
                    "border-radius:8px;padding:14px 18px;margin:14px 0;"
                    "font-family:Consolas,monospace;font-size:14px\">"
                    "Username: <b>%s</b><br>"
                    "Temporary password: <b style=\"font-size:16px\">%s</b></div>"
                    "<p>Log in at the rotor server web interface; you will be "
                    "asked to set your own password.</p>",
                    g_cfg.users[idx].name,
                    adding ? "An account has been created for you"
                           : "Your password has been reset",
                    g_cfg.users[idx].name, tpw);
                if (web_smtp_send(NULL,0,NULL,NULL,NULL,NULL, g_cfg.users[idx].email,
                                  adding ? "Your N1MM Rotor Server account"
                                         : "N1MM Rotor Server password reset",
                                  mbody, NULL, 0) == 0)
                    mailed = 1;
            }
            if (mailed) {
                snprintf(extra, sizeof(extra), ",\"mailed\":1");
            } else {
                /* no mail possible — hand the temp password to the admin once */
                char epw[24];
                json_escape(tpw, epw, sizeof(epw));
                snprintf(extra, sizeof(extra), ",\"mailed\":0,\"temp_pw\":\"%s\"", epw);
            }
            ok = 1;
        } else if (!strcmp(action,"update") && idx >= 0) {
            g_cfg.users[idx].role = role;
            if (strstr(body, "\"email\""))   /* key present: empty clears it */
                snprintf(g_cfg.users[idx].email, sizeof(g_cfg.users[idx].email), "%s", email);
            if (pw[0]) {
                user_hash_make(pw, g_cfg.users[idx].hash, sizeof(g_cfg.users[idx].hash));
                g_cfg.users[idx].must_change = 0;
            }
            ok = 1;
        } else if (!strcmp(action,"delete") && idx >= 0) {
            for (int i = idx; i < g_cfg.num_users - 1; i++)
                g_cfg.users[i] = g_cfg.users[i+1];
            g_cfg.num_users--;
            ok = 1;
        }
        if (!ok) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
        cfg_write();
    }
respond:;
    /* Respond with the (updated) account list */
    char buf[2048]; int len = 0;
    len += snprintf(buf+len, sizeof(buf)-len, "{\"users\":[");
    for (int i = 0; i < g_cfg.num_users && len < (int)sizeof(buf)-220; i++) {
        char ename[80], eml[140];
        json_escape(g_cfg.users[i].name,  ename, sizeof(ename));
        json_escape(g_cfg.users[i].email, eml,   sizeof(eml));
        len += snprintf(buf+len, sizeof(buf)-len,
                        "%s{\"name\":\"%s\",\"role\":%d,\"email\":\"%s\",\"must_change\":%d}",
                        i ? "," : "", ename, g_cfg.users[i].role, eml,
                        g_cfg.users[i].must_change);
    }
    len += snprintf(buf+len, sizeof(buf)-len, "]%s}", extra);
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: %d\r\n\r\n%s",len,buf);
}

/* POST /api/change-password {password} — logged-in account changes its own
 * password (also clears the must_change flag set by add/reset). */
static void api_change_password(int fd, const char *req)
{
    const char *tok = http_bearer(req);
    if (token_role(tok) < 0) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    char uname[32];
    if (token_user(tok, uname, sizeof(uname)) != 0 || !uname[0]) {
        const char *r = "{\"error\":\"not an account login\"}";
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(r),r);
        return;
    }
    const char *body = http_body(req);
    char pw[64] = "";
    if (body) json_field_s(body,"password",pw,sizeof(pw));
    if (strlen(pw) < 4) {
        const char *r = "{\"error\":\"password too short\"}";
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(r),r);
        return;
    }
    int idx = user_find(uname);
    if (idx < 0) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
    user_hash_make(pw, g_cfg.users[idx].hash, sizeof(g_cfg.users[idx].hash));
    g_cfg.users[idx].must_change = 0;
    cfg_write();
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n{\"ok\":1}");
}

/* POST /api/forgot-password {username} — public. When the account exists,
 * has an e-mail address and mailing is enabled, a new temporary password is
 * mailed. The response is always the same (no account enumeration). */
static void api_forgot_password(int fd, const char *req)
{
    static time_t last_reset[MAX_WEB_USERS];   /* anti-abuse cooldown */
    const char *body = http_body(req);
    char name[32] = "";
    if (body) json_field_s(body,"username",name,sizeof(name));
    int idx = name[0] ? user_find(name) : -1;
    if (idx >= 0 && g_cfg.smtp_enabled && g_cfg.users[idx].email[0] &&
        time(NULL) - last_reset[idx] > 300) {
        last_reset[idx] = time(NULL);
        char tpw[12];
        temp_password(tpw, sizeof(tpw));
        user_hash_make(tpw, g_cfg.users[idx].hash, sizeof(g_cfg.users[idx].hash));
        g_cfg.users[idx].must_change = 1;
        cfg_write();
        char mbody[1024];
        snprintf(mbody, sizeof(mbody),
            "<p>Hello <b>%s</b>,</p>"
            "<p>A password reset was requested for your account on the "
            "N1MM Rotor Server.</p>"
            "<div style=\"background:#f0f2f5;border:1px solid #d0d8e8;"
            "border-radius:8px;padding:14px 18px;margin:14px 0;"
            "font-family:Consolas,monospace;font-size:14px\">"
            "Username: <b>%s</b><br>"
            "Temporary password: <b style=\"font-size:16px\">%s</b></div>"
            "<p>Log in at the rotor server web interface; you will be asked "
            "to set your own password. If you did not request this reset you "
            "can ignore this mail.</p>",
            g_cfg.users[idx].name, g_cfg.users[idx].name, tpw);
        web_smtp_send(NULL,0,NULL,NULL,NULL,NULL, g_cfg.users[idx].email,
                      "N1MM Rotor Server password reset", mbody, NULL, 0);
    }
    const char *r = "{\"ok\":1,\"info\":\"If the account exists and has an "
                    "e-mail address, a reset mail has been sent.\"}";
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(r),r);
}

/* ─── SMTP test mail (admin only) ────────────────────────────────────────── */
/* POST /api/smtp-test — uses the posted form values (password falls back to
 * the stored one) and sends a test mail synchronously via curl. */
static void api_smtp_test(int fd, const char *req)
{
    if (token_role(http_bearer(req)) < 2) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    const char *body = http_body(req);
    char host[128]="", sec[12]="starttls", user[96]="", pass[96]="", from[96]="", to[192]="";
    int port = 587;
    if (body) {
        json_field_s(body,"smtp_host",host,sizeof(host));
        json_field_s(body,"smtp_security",sec,sizeof(sec));
        json_field_s(body,"smtp_user",user,sizeof(user));
        json_field_s(body,"smtp_pass",pass,sizeof(pass));
        json_field_s(body,"smtp_from",from,sizeof(from));
        json_field_s(body,"smtp_to",to,sizeof(to));
        double pd = json_field_d(body,"smtp_port");
        if (!JISNAN(pd) && (int)pd > 0) port = (int)pd;
    }
    char err[512] = "";
    int rc = web_smtp_send(host, port, sec, user, pass, from, to,
                           "N1MM Rotor Server - test mail",
                           "<p>Your SMTP settings are working correctly.</p>"
                           "<p>This rotor server can now mail account "
                           "passwords, password resets and storm/rotor "
                           "notifications.</p>",
                           err, sizeof(err));
    char eout[600]; json_escape(err, eout, sizeof(eout));
    char resp[760];
    int l = snprintf(resp,sizeof(resp),"{\"ok\":%d,\"detail\":\"%s\"}",
                     rc==0 ? 1 : 0, rc==0 ? "sent" : eout);
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: %d\r\n\r\n%s",l,resp);
}

/* Shared access check for GOTO/STOP. Returns the role (>= 0) when allowed
 * and fills *storm_override; writes the HTTP error response and returns -1
 * otherwise. Permission checkboxes (Accounts tab) refine the role rules. */
static int control_access(int fd, const char *req, int *storm_override)
{
    int role = token_role(http_bearer(req));
    if (role < 0) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n");
        return -1;
    }
    if (role == 0 && !g_cfg.perm_user_control) {
        const char *r = "{\"error\":\"rotor control is disabled for users\"}";
        dprintf(fd,"HTTP/1.1 403 Forbidden\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(r),r);
        return -1;
    }
    int allow_storm = (role >= 2) ||
                      (role == 1 && g_cfg.perm_mgr_storm_control) ||
                      (role == 0 && g_cfg.perm_user_storm);
    if (!allow_storm) {
        pthread_mutex_lock(&g_state_lock);
        int corr = g_wind.correcting;
        pthread_mutex_unlock(&g_state_lock);
        if (corr) {
            const char *r = "{\"error\":\"storm mode active\"}";
            dprintf(fd,"HTTP/1.1 403 Forbidden\r\nContent-Type: application/json\r\nContent-Length: %zu\r\n\r\n%s",strlen(r),r);
            return -1;
        }
    }
    *storm_override = allow_storm;
    return role;
}

/* POST /api/goto — requires a valid login when auth is configured; the
 * permission checkboxes decide who may control and who overrides the
 * storm block. */
static void api_goto(int fd, const char *req)
{
    int storm_override = 0;
    int role = control_access(fd, req, &storm_override);
    if (role < 0) return;
    const char *body = http_body(req);
    if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
    char name[64]; double az = json_field_d(body,"az");
    json_field_s(body,"rotor",name,sizeof(name));
    if (!name[0] || JISNAN(az)) {
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return;
    }
    /* Update local target; start web-side simulate if applicable */
    pthread_mutex_lock(&g_state_lock);
    for (int i=0;i<g_num_rotors;i++) {
        if (!strcmp(g_rotors[i].name,name)) {
            g_rotors[i].target_az        = az;
            g_rotors[i].moving           = 1;
            g_rotors[i].has_data         = 1;
            g_rotors[i].last_manual_goto = time(NULL);
            break;
        }
    }
    pthread_mutex_unlock(&g_state_lock);
    send_goto(name, az, storm_override);
    sse_push_rotors();
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
}

/* POST /api/stop — same access rules as /api/goto */
static void api_stop(int fd, const char *req)
{
    int storm_override = 0;
    if (control_access(fd, req, &storm_override) < 0) return;
    const char *body = http_body(req);
    if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }
    char name[64]; name[0] = '\0';
    json_field_s(body,"rotor",name,sizeof(name));
    if (!name[0]) {
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return;
    }
    pthread_mutex_lock(&g_state_lock);
    for (int i=0;i<g_num_rotors;i++) {
        if (!strcmp(g_rotors[i].name,name)) {
            g_rotors[i].moving = 0;
            break;
        }
    }
    pthread_mutex_unlock(&g_state_lock);
    send_stop(name);
    sse_push_rotors();
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
}

/* POST /api/heartbeat — refreshes session token (returns 200 or 401) */
static void api_heartbeat(int fd, const char *req)
{
    const char *tok = http_bearer(req);
    if (auth_configured() && !token_valid(tok)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
}

/* POST /api/storm
 * Body: {"on":1} | {"on":0} | {"force":1}
 * force=1 → immediately apply storm correction, bypassing sustain timer */
static void api_storm(int fd, const char *req)
{
    int role = token_role(http_bearer(req));
    if (role < 1 || (role == 1 && !g_cfg.perm_mgr_storm_toggle)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    const char *body = http_body(req);
    if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }

    double force_val = json_field_d(body, "force");
    if (!JISNAN(force_val) && (int)force_val == 1) {
        udp_send_local("STORM FORCE");
        dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
        return;
    }

    int on = (int)json_field_d(body,"on");
    send_storm(on);
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
}

/* /api/set-password was removed in v2.14 — the legacy admin/control
 * passwords are replaced by accounts (/api/users). Passwords still present
 * in the config are accepted at login until an admin account is created. */

/* Restart/reboot/shutdown: admin, or manager when perm_mgr_power is set */
static int power_access(const char *req)
{
    int role = token_role(http_bearer(req));
    return role >= 2 || (role == 1 && g_cfg.perm_mgr_power);
}

/* POST /api/reboot */
static void api_reboot(int fd, const char *req)
{
    if (!power_access(req)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
    shutdown(fd, SHUT_RDWR);      /* closed by http_conn_thread */
    sleep(1);
    sync();
    if (reboot(RB_AUTOBOOT) < 0)
        system("systemctl reboot");
}

/* POST /api/shutdown */
static void api_shutdown(int fd, const char *req)
{
    if (!power_access(req)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK");
    shutdown(fd, SHUT_RDWR);      /* closed by http_conn_thread */
    sleep(1);
    sync();
    if (reboot(RB_POWER_OFF) < 0)
        system("systemctl poweroff");
}

/* GET /api/events  — SSE stream */
typedef struct { int fd; char tok[TOKEN_LEN+1]; } SseArg;
static void *sse_client_thread(void *arg)
{
    SseArg *a = (SseArg *)arg;
    int fd = a->fd;
    char tok[TOKEN_LEN+1];
    snprintf(tok, sizeof(tok), "%s", a->tok);
    free(a);
    dprintf(fd,
        "HTTP/1.1 200 OK\r\n"
        "Content-Type: text/event-stream\r\n"
        "Cache-Control: no-cache\r\n"
        "Connection: keep-alive\r\n"
        "X-Accel-Buffering: no\r\n"   /* nginx reverse proxy: stream, don't buffer */
        "Access-Control-Allow-Origin: *\r\n\r\n");
    /* Register client BEFORE pushing — otherwise broadcasts miss this fd */
    sse_add(fd, tok);
    /* Send current state to all registered clients (includes this new one) */
    sse_push_rotors();
    sse_push_wind();
    sse_push_hist();
    /* Keep thread alive; SSE broadcasts come from unix_rx_thread.
     * Detect client disconnect via heartbeat. */
    while (g_running) {
        /* send keepalive comment every 15 s */
        sleep(15);
        if (send(fd, ": ka\n\n", 6, MSG_NOSIGNAL) < 0) break;
    }
    sse_remove(fd);
    close(fd);
    return NULL;
}

/* Refresh config from disk WITHOUT touching g_rotors live state.
 * Only updates g_cfg scalar fields (storm_enabled etc.) and preserves
 * the current rotor runtime state (has_data, current_az, target_az). */
static void cfg_refresh_from_disk(void)
{
    FILE *f = fopen(g_config_path, "r");
    if (!f) return;
    char line[MAX_LINE];
    int disk_num_rotors = -1;
    while (fgets(line, sizeof(line), f)) {
        int l = (int)strlen(line);
        while (l > 0 && (line[l-1]=='\n'||line[l-1]=='\r'||line[l-1]==' ')) line[--l]='\0';
        if (line[0]=='#' || line[0]=='\0') continue;
        char *eq = strchr(line, '='); if (!eq) continue;
        *eq = '\0';
        const char *k = line, *v = eq+1;
        if (!strcmp(k,"storm_enabled")) {
            g_cfg.storm_enabled = atoi(v);
        } else if (!strcmp(k,"num_rotors")) {
            disk_num_rotors = atoi(v);
            if (disk_num_rotors > MAX_ROTORS) disk_num_rotors = MAX_ROTORS;
            g_cfg.num_rotors = disk_num_rotors;
        } else {
            int idx = -1; char field[64];
            if (sscanf(k,"rotor%d_%63s",&idx,field)==2 && idx>=0 && idx<MAX_ROTORS) {
                WebRotorCfg *r = &g_cfg.rotors[idx];
                if (!strcmp(field,"name"))      snprintf(r->name,    sizeof(r->name),    "%s",v);
                if (!strcmp(field,"by_path"))   snprintf(r->by_path, sizeof(r->by_path), "%s",v);
                if (!strcmp(field,"protocol"))  snprintf(r->protocol,sizeof(r->protocol),"%s",v);
                if (!strcmp(field,"baud"))           r->baud            = atoi(v);
                if (!strcmp(field,"offset"))         r->offset          = atoi(v);
                if (!strcmp(field,"simulate"))       r->simulate        = atoi(v);
                if (!strcmp(field,"storm_enabled"))  r->storm_enabled   = atoi(v);
                if (!strcmp(field,"storm_offset"))   r->storm_offset    = atoi(v);
                if (!strcmp(field,"always_controllable")) r->always_controllable = atoi(v);
                if (!strcmp(field,"return_timeout_min"))  r->return_timeout_min  = atoi(v);
                if (!strcmp(field,"pos_lat"))              r->pos_lat             = atof(v);
                if (!strcmp(field,"pos_lon"))               r->pos_lon             = atof(v);
                if (!strcmp(field,"map_line_len_m"))       r->map_line_len_m      = atof(v);
            }
        }
    }
    fclose(f);

    /* Extend g_num_rotors if disk has more rotors than runtime currently knows */
    if (disk_num_rotors > g_num_rotors) {
        pthread_mutex_lock(&g_state_lock);
        for (int i = g_num_rotors; i < disk_num_rotors; i++) {
            snprintf(g_rotors[i].name, sizeof(g_rotors[i].name),
                     "%s", g_cfg.rotors[i].name);
            g_rotors[i].has_data   = g_cfg.rotors[i].simulate ? 1 : 0;
            g_rotors[i].current_az = 0.0;
            g_rotors[i].target_az  = 0.0;
            g_rotors[i].moving     = 0;
        }
        g_num_rotors = disk_num_rotors;
        pthread_mutex_unlock(&g_state_lock);
    }
}

/* GET /api/config */
static void api_get_config(int fd)
{
    /* Refresh scalars from disk (storm_enabled, simulate, etc.)
     * without resetting live rotor state */
    cfg_refresh_from_disk();

    static char buf[16384];
    int len = config_to_json(buf, sizeof(buf));
    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
        "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n",len);
    send(fd, buf, (size_t)len, MSG_NOSIGNAL);
}

/* ─── VOACAP propagation buffer (declarations; logic further below) ─────── */
#define PROP_CACHE_MAX   12
#define PROP_TTL_SECS    3900   /* VOACAP predictions are hourly — cache the hour */
#define PROP_RETRY_SECS  300    /* wait after a failed/rate-limited fetch        */
#define PROP_RETRY_CONN  30     /* same, when nothing listens on the server yet    */
#define PROP_MIN_LEN     4096   /* a one-colour map compresses to ~1 KB: no data   */
#define PROP_SPACING_SECS 15    /* min gap between two upstream fetches (no bursts) */
#define PROP_W           720
#define PROP_H           360
typedef struct {
    double         mhz;
    time_t         fetched;    /* 0 = no data in this slot */
    time_t         last_try;   /* last upstream attempt (success or failure) */
    int            utc_hour;
    unsigned char *data;
    size_t         len;
    char           lengths[64];
    time_t         busy_since; /* being fetched/calculated right now, else 0 */
    int            took;       /* duration of the last successful fetch (s)  */
    char           err[80];    /* why the last attempt failed ("" = it didn't) */
} PropEntry;
static PropEntry       g_prop[PROP_CACHE_MAX];
static volatile int    g_prop_kick;   /* config changed: prop_thread looks right away */
static pthread_mutex_t g_prop_lock = PTHREAD_MUTEX_INITIALIZER;

/* POST /api/config — manager (role 1) or admin (role 2).
 * An admin may change everything. A manager only gets the sections their
 * permission checkboxes allow (rotors / meteo / storm settings); everything
 * else — server, web, SMTP, accounts, permissions — is taken from the
 * current config regardless of what was posted. */
static void api_post_config(int fd, const char *req)
{
    int role = token_role(http_bearer(req));
    int mgr_any = g_cfg.perm_mgr_rotors || g_cfg.perm_mgr_meteo || g_cfg.perm_mgr_storm_cfg;
    if (role < 1 || (role == 1 && !mgr_any)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    const char *body = http_body(req);
    if (!body) { dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return; }

    /* Parse the full posted config, then merge per permission */
    WebConfig in = g_cfg;
    json_to_config(body, &in);

    /* Safety check: reject if parsed rotor count doesn't match num_rotors claim.
     * This catches truncated POST bodies (partial JSON) before they reach disk. */
    double claimed = json_field_d(body, "num_rotors");
    if (!JISNAN(claimed) && (int)claimed != in.num_rotors) {
        const char *e = "{\"error\":\"rotor count mismatch — request body may be truncated\"}";
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n"
                   "Content-Length: %zu\r\n\r\n%s", strlen(e), e);
        return;
    }

    WebConfig nc;
    if (role >= 2) {
        nc = in;
    } else {
        nc = g_cfg;
        if (g_cfg.perm_mgr_rotors) {
            nc.num_rotors = in.num_rotors;
            memcpy(nc.rotors, in.rotors, sizeof(nc.rotors));
            nc.prop_enabled = in.prop_enabled;
            nc.prop_watts   = in.prop_watts;
            memcpy(nc.prop_mode,   in.prop_mode,   sizeof(nc.prop_mode));
            memcpy(nc.prop_server, in.prop_server, sizeof(nc.prop_server));
        }
        if (g_cfg.perm_mgr_meteo) {
            nc.wind_enabled = in.wind_enabled;
            snprintf(nc.wind_source,   sizeof(nc.wind_source),   "%s", in.wind_source);
            snprintf(nc.wind_priority, sizeof(nc.wind_priority), "%s", in.wind_priority);
            nc.wind_lat = in.wind_lat;
            nc.wind_lon = in.wind_lon;
            nc.wind_interval_min = in.wind_interval_min;
            snprintf(nc.wind_serial_device, sizeof(nc.wind_serial_device), "%s", in.wind_serial_device);
            nc.wind_serial_baud = in.wind_serial_baud;
            nc.wind_udp_port    = in.wind_udp_port;
            snprintf(nc.wind_owm_apikey,  sizeof(nc.wind_owm_apikey),  "%s", in.wind_owm_apikey);
            snprintf(nc.wind_wapi_apikey, sizeof(nc.wind_wapi_apikey), "%s", in.wind_wapi_apikey);
            nc.wind_ecowitt_port = in.wind_ecowitt_port;
            snprintf(nc.wind_ecowitt_passkey, sizeof(nc.wind_ecowitt_passkey), "%s", in.wind_ecowitt_passkey);
            snprintf(nc.wind_ecowitt_fallback, sizeof(nc.wind_ecowitt_fallback), "%s", in.wind_ecowitt_fallback);
            nc.wind_ecowitt_fallback_min = in.wind_ecowitt_fallback_min;
            snprintf(nc.wind_ecowitt_fwd_host, sizeof(nc.wind_ecowitt_fwd_host), "%s", in.wind_ecowitt_fwd_host);
            nc.wind_ecowitt_fwd_port = in.wind_ecowitt_fwd_port;
            snprintf(nc.wind_ecowitt_fwd_path, sizeof(nc.wind_ecowitt_fwd_path), "%s", in.wind_ecowitt_fwd_path);
            nc.wind_ecowitt_correction = in.wind_ecowitt_correction;
            snprintf(nc.wind_ecowitt_fwd_passkey, sizeof(nc.wind_ecowitt_fwd_passkey), "%s", in.wind_ecowitt_fwd_passkey);
        }
        if (g_cfg.perm_mgr_storm_cfg) {
            nc.storm_threshold_bft = in.storm_threshold_bft;
            nc.storm_sustain_min   = in.storm_sustain_min;
            nc.storm_release_min   = in.storm_release_min;
            nc.storm_interval_min  = in.storm_interval_min;
            nc.storm_block_manual  = in.storm_block_manual;
        }
    }

    /* storm_enabled is managed by the server (STORM ON/OFF); preserve it */
    nc.storm_enabled = g_cfg.storm_enabled;
    int prop_src_changed = strcmp(g_cfg.prop_server, nc.prop_server) != 0;
    g_cfg = nc;
    g_prop_kick = 1;
    if (prop_src_changed) {
        /* New propagation source → invalidate the buffer so prop_thread
         * fetches fresh maps from it right away */
        pthread_mutex_lock(&g_prop_lock);
        for (int i = 0; i < PROP_CACHE_MAX; i++)
            { g_prop[i].fetched = 0; g_prop[i].last_try = 0; }
        pthread_mutex_unlock(&g_prop_lock);
    }

    if (cfg_write() != 0) {
        const char *e = "{\"error\":\"config write failed\"}";
        dprintf(fd,"HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n"
                   "Content-Length: %zu\r\n\r\n%s", strlen(e), e);
        return;
    }

    /* Reseed runtime rotor list */
    pthread_mutex_lock(&g_state_lock);
    g_num_rotors = g_cfg.num_rotors;
    for (int i = 0; i < g_num_rotors; i++) {
        snprintf(g_rotors[i].name, sizeof(g_rotors[i].name), "%s", g_cfg.rotors[i].name);
        /* Simulate rotors: mark as having data immediately so compass draws */
        if (g_cfg.rotors[i].simulate && !g_rotors[i].has_data) {
            g_rotors[i].has_data   = 1;
            g_rotors[i].current_az = 0;
            g_rotors[i].target_az  = 0;
        }
    }
    pthread_mutex_unlock(&g_state_lock);

    /* Check if restart is requested */
    double restart_val = json_field_d(body, "restart_server");
    if (!JISNAN(restart_val) && (int)restart_val == 1) {
        /* Restart server asynchronously so we can send response first */
        dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 19\r\n\r\n{\"ok\":1,\"restarted\":1}");
        system("sudo systemctl restart n1mm_rotor_server 2>/dev/null &");
        return;
    }

    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n{\"ok\":1}");
}

/* GET /api/devices — list /dev/serial/by-path */
static void api_devices(int fd, const char *req)
{
    int role = token_role(http_bearer(req));
    if (role < 1 || (role == 1 && !g_cfg.perm_mgr_rotors)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    char buf[4096];
    int len = list_serial_devices(buf, sizeof(buf));
    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
        "Content-Length: %d\r\nAccess-Control-Allow-Origin: *\r\n\r\n", len);
    send(fd, buf, (size_t)len, MSG_NOSIGNAL);
}

/* POST /api/restart — restart n1mm_rotor_server service */
static void api_restart(int fd, const char *req)
{
    if (!power_access(req)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n{\"ok\":1}");
    system("sudo systemctl restart n1mm_rotor_server 2>/dev/null &");
}

/* ─── VOACAP propagation overlay (data from an Open HamClock Backend) ────
 * GET /api/prop?mhz=14.10 proxies the OHB area-coverage map so the browser
 * never talks to the OHB server itself (no CORS there, and one shared cache
 * per band instead of one fetch per client). The response body is the raw
 * OHB payload: zlib(day BMP) + zlib(night BMP), RGB565 BITMAPV4, top-down,
 * equirectangular PROP_W x PROP_H; the X-2Z-Lengths response header carries
 * the two compressed lengths. Maps are refreshed every 15 minutes and when
 * the UTC hour changes (VOACAP predictions are per hour). */

/* Add a line to the server log file (n1mm_rotor_server writes to the same file,
 * both in append mode); log_tail_thread passes it on to the open browsers. */
static void web_log(const char *fmt, ...)
{
    char msg[512];
    va_list ap;
    va_start(ap, fmt);
    vsnprintf(msg, sizeof(msg), fmt, ap);
    va_end(ap);
    time_t now = time(NULL);
    struct tm t; localtime_r(&now, &t);
    char ts[32]; strftime(ts, sizeof(ts), "%Y-%m-%d %H:%M:%S", &t);
    printf("[%s] %s\n", ts, msg);
    fflush(stdout);
    if (!g_cfg.logfile[0]) return;
    FILE *f = fopen(g_cfg.logfile, "a");
    if (!f) return;
    fprintf(f, "[%s] %s\n", ts, msg);
    fclose(f);
}

/* VOACAP MODE parameter = required SNR in dB for the mode */
static int prop_mode_snr(void)
{
    if (!strcasecmp(g_cfg.prop_mode, "SSB"))  return 38;
    if (!strcasecmp(g_cfg.prop_mode, "FT8"))  return 13;
    if (!strcasecmp(g_cfg.prop_mode, "FT4"))  return 17;
    if (!strcasecmp(g_cfg.prop_mode, "WSPR")) return 3;
    return 19; /* CW */
}

/* Case-insensitive header lookup inside the response header block */
static const char *prop_find_hdr(const char *hdrs, const char *hdrs_end, const char *name)
{
    size_t nl = strlen(name);
    for (const char *p = hdrs; p + nl < hdrs_end; p++) {
        if ((p == hdrs || (p[-1] == '\n')) && strncasecmp(p, name, nl) == 0)
            return p + nl;
    }
    return NULL;
}

/* Fetch one area map from the OHB server into *e. Returns 0 on success, else
 * the reason in e->err (-3 = nothing listens there, so worth a quick retry). */
static int prop_fetch(double mhz, PropEntry *e)
{
    #define PROP_FAIL(rc, ...) do { snprintf(e->err, sizeof(e->err), __VA_ARGS__); \
                                    free(buf); return (rc); } while (0)
    time_t now = time(NULL);
    struct tm ut; gmtime_r(&now, &ut);
    char host[160];
    shq(g_cfg.prop_server[0] ? g_cfg.prop_server : "ohb.hamclock.app", host, sizeof(host));

    char cmd[768];
    snprintf(cmd, sizeof(cmd),
        "curl -s --max-time 180 -D -"
        " -A 'N1MMRotorServer/" VERSION " (+https://www.ham4life.com)'"
        " 'http://%.150s/ham/HamClock/fetchVOACAPArea.pl"
        "?YEAR=%d&MONTH=%d&UTC=%d&TXLAT=%.3f&TXLNG=%.3f&PATH=0&WATTS=%d"
        "&MHZ=%.2f&TOA=3.0&MODE=%d&WIDTH=%d&HEIGHT=%d'",
        host, ut.tm_year + 1900, ut.tm_mon + 1, ut.tm_hour,
        g_cfg.wind_lat, g_cfg.wind_lon,
        g_cfg.prop_watts > 0 ? g_cfg.prop_watts : 100,
        mhz, prop_mode_snr(), PROP_W, PROP_H);

    unsigned char *buf = NULL;
    FILE *p = popen(cmd, "r");
    if (!p) PROP_FAIL(-1, "cannot run curl");
    size_t cap = 65536, n = 0;
    buf = malloc(cap);
    if (!buf) { pclose(p); PROP_FAIL(-1, "out of memory"); }
    size_t rd;
    while ((rd = fread(buf + n, 1, cap - n, p)) > 0) {
        n += rd;
        if (n == cap) {
            if (cap >= 8u*1024*1024) break;          /* sanity cap */
            unsigned char *t = realloc(buf, cap *= 2);
            if (!t) { pclose(p); PROP_FAIL(-1, "out of memory"); }
            buf = t;
        }
    }
    int st = pclose(p);
    int cx = (st != -1 && WIFEXITED(st)) ? WEXITSTATUS(st) : -1;   /* curl exit code */
    if (cx == 7)   PROP_FAIL(-3, "no connection, the server is not running or still starting");
    if (cx == 6)   PROP_FAIL(-1, "server name not found");
    if (cx == 28)  PROP_FAIL(-1, "no answer within 180 s");
    if (cx == 127) PROP_FAIL(-1, "curl is not installed");

    /* Split headers / body */
    unsigned char *body = NULL;
    for (size_t i = 0; i + 3 < n; i++)
        if (buf[i]=='\r' && buf[i+1]=='\n' && buf[i+2]=='\r' && buf[i+3]=='\n')
            { body = buf + i + 4; break; }
    if (!body) PROP_FAIL(-1, "no usable answer (curl code %d)", cx);
    buf[(body - buf) - 2] = '\0';   /* NUL-terminate the header block */
    if (!strstr((char *)buf, " 200")) {
        int http = 0; sscanf((char *)buf, "HTTP/%*s %d", &http);
        PROP_FAIL(-1, "the server answered HTTP %d", http);
    }
    /* OHB answers rate-limited requests with HTTP 200 + a watermark map
     * ("RATE LIMITING IN EFFECT") instead of real data; the only reliable
     * marker is its X-Generator header — never cache/show such a map */
    if (prop_find_hdr((char *)buf, (char *)body, "X-Generator: OHB-voacap-ratelimit") ||
        prop_find_hdr((char *)buf, (char *)body, "X-Rate-Limited"))
        PROP_FAIL(-2, "the server is too busy (rate limit)");
    /* A calculation that failed also gives HTTP 200, with a one-colour map */
    if (n - (size_t)(body - buf) < PROP_MIN_LEN)
        PROP_FAIL(-1, "empty map, the calculation on the server failed");

    char lengths[64] = "";
    const char *lh = prop_find_hdr((char *)buf, (char *)body, "X-2Z-lengths:");
    if (lh) {
        while (*lh == ' ') lh++;
        size_t i = 0;
        while (lh[i] && lh[i] != '\r' && lh[i] != '\n' && i < sizeof(lengths)-1)
            { lengths[i] = lh[i]; i++; }
        lengths[i] = '\0';
    }

    size_t blen = n - (size_t)(body - buf);
    unsigned char *copy = malloc(blen);
    if (!copy) PROP_FAIL(-1, "out of memory");
    memcpy(copy, body, blen);
    free(buf);

    free(e->data);
    e->data     = copy;
    e->len      = blen;
    e->mhz      = mhz;
    e->fetched  = now;
    e->utc_hour = ut.tm_hour;
    snprintf(e->lengths, sizeof(e->lengths), "%s", lengths);
    return 0;
    #undef PROP_FAIL
}

/* Known overlay bands (must match BAND_MHZ in app.js) */
static double prop_band_mhz(const char *b)
{
    static const struct { const char *name; double mhz; } T[] = {
        {"160m",1.85},{"80m",3.65},{"60m",5.36},{"40m",7.10},{"30m",10.12},
        {"20m",14.10},{"17m",18.10},{"15m",21.10},{"12m",24.95},{"10m",28.40},
        {"6m",50.10}};
    for (size_t i = 0; i < sizeof(T)/sizeof(T[0]); i++)
        if (!strcasecmp(b, T[i].name)) return T[i].mhz;
    return 0;
}

/* ── On-disk persistence of the prefetch buffer ──
 * Maps survive a web-service restart / reboot, so nothing is re-fetched
 * from the OHB server unless it is actually stale (different UTC hour). */
static void prop_cache_path(char *out, size_t outsz, double mhz)
{
    char name[32];
    snprintf(name, sizeof(name), "prop_%04.0f.map", mhz * 100);
    snprintf(out, outsz, "%s", g_config_path);
    char *s = strrchr(out, '/');
    if (s) snprintf(s + 1, outsz - (size_t)(s + 1 - out), "%s", name);
    else   snprintf(out, outsz, "%s", name);
}

/* Must be called with g_prop_lock held */
static void prop_save_entry_locked(const PropEntry *e)
{
    if (!e->data) return;
    char p[560]; prop_cache_path(p, sizeof(p), e->mhz);
    FILE *f = fopen(p, "wb");
    if (!f) return;
    fprintf(f, "%.2f %lld %d %s\n", e->mhz, (long long)e->fetched, e->utc_hour,
            e->lengths[0] ? e->lengths : "-");
    fwrite(e->data, 1, e->len, f);
    fclose(f);
}

static void prop_cache_load(void)
{
    char dir[560];
    snprintf(dir, sizeof(dir), "%s", g_config_path);
    char *s = strrchr(dir, '/');
    if (s) *s = '\0'; else snprintf(dir, sizeof(dir), ".");
    DIR *d = opendir(dir);
    if (!d) return;
    struct dirent *de;
    int n = 0;
    while ((de = readdir(d)) != NULL && n < PROP_CACHE_MAX) {
        if (strncmp(de->d_name, "prop_", 5) != 0 || !strstr(de->d_name, ".map"))
            continue;
        char p[820]; snprintf(p, sizeof(p), "%s/%s", dir, de->d_name);
        FILE *f = fopen(p, "rb");
        if (!f) continue;
        char hdr[160];
        double mhz = 0; long long ft = 0; int uh = -1; char lens[64] = "";
        if (!fgets(hdr, sizeof(hdr), f) ||
            sscanf(hdr, "%lf %lld %d %63s", &mhz, &ft, &uh, lens) < 3 ||
            mhz <= 0) { fclose(f); continue; }
        long hlen = ftell(f);
        fseek(f, 0, SEEK_END);
        long total = ftell(f);
        fseek(f, hlen, SEEK_SET);
        if (total <= hlen) { fclose(f); continue; }
        size_t blen = (size_t)(total - hlen);
        if (blen < 100 || blen > 8u*1024*1024) { fclose(f); continue; }
        unsigned char *buf = malloc(blen);
        if (!buf || fread(buf, 1, blen, f) != blen) { free(buf); fclose(f); continue; }
        fclose(f);
        PropEntry *e = &g_prop[n++];
        e->mhz      = mhz;
        e->fetched  = (time_t)ft;
        e->utc_hour = uh;
        e->last_try = 0;
        e->data     = buf;
        e->len      = blen;
        snprintf(e->lengths, sizeof(e->lengths), "%s",
                 strcmp(lens, "-") ? lens : "");
        /* A stale map is still loaded: it is shown immediately while
         * prop_thread quietly fetches the current hour. */
    }
    closedir(d);
}

/* Fetch one band and store it in the buffer (respects the per-entry
 * retry back-off; spacing between bands is handled by prop_thread). */
static void prop_refresh(double mhz, const char *band)
{
    time_t now = time(NULL);
    pthread_mutex_lock(&g_prop_lock);
    int slot = -1, empty = -1, oldest = 0;
    for (int i = 0; i < PROP_CACHE_MAX; i++) {
        if (g_prop[i].mhz > 0 && fabs(g_prop[i].mhz - mhz) < 0.01) { slot = i; break; }
        if (g_prop[i].mhz <= 0 && empty < 0) empty = i;
        if (g_prop[i].fetched < g_prop[oldest].fetched) oldest = i;
    }
    if (slot < 0) {
        slot = empty >= 0 ? empty : oldest;
        free(g_prop[slot].data);
        memset(&g_prop[slot], 0, sizeof(g_prop[slot]));
        g_prop[slot].mhz = mhz;
    }
    if ((now - g_prop[slot].last_try) < PROP_RETRY_SECS) {
        pthread_mutex_unlock(&g_prop_lock); return;
    }
    g_prop[slot].last_try   = now;
    g_prop[slot].busy_since = now;
    char olderr[80]; snprintf(olderr, sizeof(olderr), "%s", g_prop[slot].err);
    pthread_mutex_unlock(&g_prop_lock);
    char server[128];
    snprintf(server, sizeof(server), "%s",
             g_cfg.prop_server[0] ? g_cfg.prop_server : "ohb.hamclock.app");
    if (!olderr[0]) web_log("VOACAP: calculating %s map on %s", band, server);

    PropEntry fresh; memset(&fresh, 0, sizeof(fresh));
    int rc   = prop_fetch(mhz, &fresh);
    int took = (int)(time(NULL) - now);
    int wait = rc == -3 ? PROP_RETRY_CONN : PROP_RETRY_SECS;
    if (rc == 0)
        web_log("VOACAP: %s map ready after %d s", band, took);
    else if (strcmp(olderr, fresh.err))      /* the same error again: no new line */
        web_log("VOACAP: %s map failed on %s: %s. Trying again every %d s",
                band, server, fresh.err, wait);

    pthread_mutex_lock(&g_prop_lock);
    /* Re-locate by mhz (the slot is pinned by its mhz while we fetched) */
    for (int i = 0; i < PROP_CACHE_MAX; i++) {
        if (g_prop[i].mhz > 0 && fabs(g_prop[i].mhz - mhz) < 0.01) {
            g_prop[i].busy_since = 0;
            snprintf(g_prop[i].err, sizeof(g_prop[i].err), "%s", fresh.err);
            /* last_try 0 = the source was changed meanwhile: go again at once */
            if (rc != 0 && g_prop[i].last_try)
                g_prop[i].last_try = time(NULL) - PROP_RETRY_SECS + wait;
            if (rc == 0 && fresh.data) {
                g_prop[i].took     = took;
                free(g_prop[i].data);
                g_prop[i].data     = fresh.data;
                g_prop[i].len      = fresh.len;
                g_prop[i].fetched  = fresh.fetched;
                g_prop[i].utc_hour = fresh.utc_hour;
                snprintf(g_prop[i].lengths, sizeof(g_prop[i].lengths), "%s", fresh.lengths);
                fresh.data = NULL;
                prop_save_entry_locked(&g_prop[i]);
            }
            break;
        }
    }
    pthread_mutex_unlock(&g_prop_lock);
    free(fresh.data);   /* failed/rate-limited (or slot vanished): keep old map */
}

static int prop_local_up(void);

/* The bands the rotors ask for, without duplicates. Returns how many. */
typedef struct { double mhz; char name[8]; } PropBand;
static int prop_wanted(PropBand *want)
{
    int nw = 0;
    for (int i = 0; i < g_cfg.num_rotors; i++) {
        char tmp[64], *sv = NULL;
        snprintf(tmp, sizeof(tmp), "%s", g_cfg.rotors[i].prop_band);
        for (char *tok = strtok_r(tmp, ",", &sv); tok && nw < PROP_CACHE_MAX;
             tok = strtok_r(NULL, ",", &sv)) {
            while (*tok == ' ') tok++;
            double mhz = prop_band_mhz(tok);
            int dup = mhz <= 0;
            for (int j = 0; j < nw; j++) if (fabs(want[j].mhz - mhz) < 0.01) dup = 1;
            if (dup) continue;
            want[nw].mhz = mhz;
            snprintf(want[nw++].name, sizeof(want[0].name), "%.7s", tok);
        }
    }
    return nw;
}

/* A map of the current UTC hour? Must be called with g_prop_lock held */
static int prop_is_fresh(const PropEntry *e, time_t now)
{
    struct tm ut; gmtime_r(&now, &ut);
    return e->data && e->fetched && (now - e->fetched) < PROP_TTL_SECS &&
           e->utc_hour == ut.tm_hour;
}

/* Background prefetch: keeps one fresh map per configured rotor band in the
 * buffer, so page loads are ALWAYS served from memory and never trigger an
 * upstream request themselves. Runs twice per minute; refreshes a band when
 * the UTC hour changed, with PROP_SPACING_SECS between upstream calls. */
static void *prop_thread(void *arg)
{
    (void)arg;
    sleep(5);   /* let the network / config settle after start-up */
    int was_up = -2, was_on = -1;
    while (g_running) {
        g_prop_kick = 0;
        /* Log the state of the local server and the overlay when it changes,
         * also while the overlay is off */
        int up = prop_local_up(), on = g_cfg.prop_enabled ? 1 : 0;
        if (up != was_up && up >= 0)
            web_log("VOACAP: server %s %s", g_cfg.prop_server, up ? "is running" : "is not running");
        if (on != was_on)
            web_log("VOACAP: overlay is %s", on ? "on" : "off, no maps are calculated");
        was_up = up; was_on = on;
        if (g_cfg.prop_enabled) {
            PropBand want[PROP_CACHE_MAX];
            int nw = prop_wanted(want);
            for (int i = 0; i < nw && g_running; i++) {
                time_t now = time(NULL);
                int skip = 0;
                pthread_mutex_lock(&g_prop_lock);
                for (int j = 0; j < PROP_CACHE_MAX; j++)
                    if (g_prop[j].mhz > 0 && fabs(g_prop[j].mhz - want[i].mhz) < 0.01 &&
                        (prop_is_fresh(&g_prop[j], now) ||
                         (now - g_prop[j].last_try) < PROP_RETRY_SECS)) skip = 1;
                pthread_mutex_unlock(&g_prop_lock);
                if (skip) continue;
                prop_refresh(want[i].mhz, want[i].name);
                for (int s = 0; s < PROP_SPACING_SECS && g_running; s++) sleep(1);
            }
        }
        for (int s = 0; s < 30 && g_running && !g_prop_kick; s++) sleep(1);
    }
    return NULL;
}

/* Is the VOACAP server on this machine up? 1 = yes, 0 = no, -1 = not local */
static int prop_local_up(void)
{
    char host[128]; int port = 80;
    snprintf(host, sizeof(host), "%s", g_cfg.prop_server);
    char *c = strchr(host, ':');
    if (c) { *c = '\0'; port = atoi(c + 1); }
    if (!strcasecmp(host, "localhost")) snprintf(host, sizeof(host), "127.0.0.1");
    if (strncmp(host, "127.", 4)) return -1;
    struct sockaddr_in a; memset(&a, 0, sizeof(a));
    a.sin_family = AF_INET;
    a.sin_port   = htons((uint16_t)port);
    if (inet_pton(AF_INET, host, &a.sin_addr) != 1) return -1;
    int s = socket(AF_INET, SOCK_STREAM, 0);
    if (s < 0) return -1;
    int up = connect(s, (struct sockaddr *)&a, sizeof(a)) == 0;
    close(s);
    return up;
}

/* GET /api/prop/status — what the propagation server is doing, per band */
static void api_prop_status(int fd)
{
    char buf[4096]; size_t n = 0;
    #define ADD(...) do { if (n < sizeof(buf)) \
        n += (size_t)snprintf(buf + n, sizeof(buf) - n, __VA_ARGS__); } while (0)
    time_t now = time(NULL);
    int up = prop_local_up();
    ADD("{\"enabled\":%d,\"local\":%d,\"up\":%d,\"bands\":[",
        g_cfg.prop_enabled ? 1 : 0, up >= 0, up);
    PropBand want[PROP_CACHE_MAX];
    int nw = g_cfg.prop_enabled ? prop_wanted(want) : 0;
    pthread_mutex_lock(&g_prop_lock);
    for (int i = 0; i < nw; i++) {
        const PropEntry *e = NULL;
        for (int j = 0; j < PROP_CACHE_MAX; j++)
            if (g_prop[j].mhz > 0 && fabs(g_prop[j].mhz - want[i].mhz) < 0.01) e = &g_prop[j];
        const char *state = "queued"; long secs = 0;
        if (e && e->busy_since)              { state = "busy";  secs = (long)(now - e->busy_since); }
        else if (e && prop_is_fresh(e, now)) { state = "ready"; }
        else if (e && e->err[0])             { state = "error";
                                               secs = (long)(e->last_try + PROP_RETRY_SECS - now);
                                               if (secs < 0) secs = 0; }
        char err[170]; json_escape(e ? e->err : "", err, sizeof(err));
        ADD("%s{\"band\":\"%s\",\"state\":\"%s\",\"secs\":%ld,\"map\":%d,"
            "\"fetched\":%lld,\"hour\":%d,\"took\":%d,\"error\":\"%s\"}",
            i ? "," : "", want[i].name, state, secs, e && e->data ? 1 : 0,
            (long long)(e && e->data ? e->fetched : 0), e ? e->utc_hour : 0,
            e ? e->took : 0, err);
    }
    pthread_mutex_unlock(&g_prop_lock);
    ADD("]}");
    #undef ADD
    dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                "Cache-Control: no-store\r\nContent-Length: %zu\r\n\r\n%s", strlen(buf), buf);
}

/* First number in a file such as /proc/uptime, or -1 */
static double read_number(const char *path)
{
    double v = -1;
    FILE *f = fopen(path, "r");
    if (f) { if (fscanf(f, "%lf", &v) != 1) v = -1; fclose(f); }
    return v;
}

/* GET /api/health — live state of every part, for the Status panel. Same
 * access as the server log. VOACAP and updates have their own endpoints. */
static void api_health(int fd, const char *req)
{
    if (auth_configured() && token_role(http_bearer(req)) < 0) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    char buf[12288]; size_t n = 0;
    #define ADD(...) do { if (n < sizeof(buf)) \
        n += (size_t)snprintf(buf + n, sizeof(buf) - n, __VA_ARGS__); } while (0)
    time_t now = time(NULL);
    int up = g_srv_up;
    char esc[540];
    ADD("{\"version\":\"%s\",\"server\":{\"up\":%d,\"secs\":%lld},\"rotors\":[",
        VERSION, up, g_srv_since ? (long long)(now - g_srv_since) : -1LL);

    pthread_mutex_lock(&g_state_lock);
    for (int i = 0; i < g_num_rotors; i++) {
        const RotorState  *r = &g_rotors[i];
        const WebRotorCfg *c = &g_cfg.rotors[i];
        /* USB port of the controller: 1 = present, 0 = missing, -1 = unknown */
        int port = -1;
        if (!c->simulate && c->by_path[0]) {
            char p[320];
            snprintf(p, sizeof(p), "%s%s", c->by_path[0] == '/' ? "" :
                     !strncmp(c->by_path, "tty", 3) ? "/dev/" : "/dev/serial/by-path/", c->by_path);
            port = access(p, F_OK) == 0;
        }
        json_escape(r->name, esc, sizeof(esc));
        ADD("%s{\"name\":\"%s\",\"online\":%d,\"simulate\":%d,\"port\":%d,\"az\":%.1f,"
            "\"target\":%.1f,\"moving\":%d,\"age\":%lld,\"storm\":%d}",
            i ? "," : "", esc, up && r->has_data, c->simulate ? 1 : 0, port,
            r->current_az, r->target_az, r->moving,
            r->last_rx ? (long long)(now - r->last_rx) : -1LL, c->storm_enabled ? 1 : 0);
    }
    WindState w = g_wind;
    pthread_mutex_unlock(&g_state_lock);

    /* Name of the weather source in use: entry <fallback> of the priority list */
    char prio[128], src[24] = "";
    snprintf(prio, sizeof(prio), "%s", g_cfg.wind_priority[0] ? g_cfg.wind_priority
                                     : g_cfg.wind_source);
    char *save = NULL; int idx = 0;
    for (char *t = strtok_r(prio, ", ", &save); t; t = strtok_r(NULL, ", ", &save), idx++)
        if (idx == (w.has_data ? w.fallback : 0)) snprintf(src, sizeof(src), "%.20s", t);
    long long age = w.has_data && w.fetch_time > 0 ? (long long)(now - w.fetch_time) : -1;
    int limit = !strcmp(src, "ecowitt")
              ? (g_cfg.wind_ecowitt_fallback_min > 0 ? g_cfg.wind_ecowitt_fallback_min : 5) * 60
              : (g_cfg.wind_interval_min > 0 ? g_cfg.wind_interval_min : 15) * 120 + 60;
    json_escape(src, esc, sizeof(esc));
    ADD("],\"weather\":{\"enabled\":%d,\"source\":\"%s\",\"fallback\":%d,\"age\":%lld,"
        "\"stale\":%d,\"dir\":%.0f,\"bft\":%d}",
        g_cfg.wind_enabled ? 1 : 0, esc, w.has_data ? w.fallback : 0, age,
        age > limit, w.dir, w.bft);
    ADD(",\"storm\":{\"on\":%d,\"correcting\":%d,\"timer\":%d,\"threshold\":%d}",
        w.has_data ? w.storm_active : g_cfg.storm_enabled, w.correcting, w.timer_secs,
        g_cfg.storm_threshold_bft);
    json_escape(g_cfg.smtp_host, esc, sizeof(esc));
    ADD(",\"mail\":{\"enabled\":%d,\"host\":\"%s\"}",
        g_cfg.smtp_enabled ? 1 : 0, esc);

    struct statvfs vfs; double free_mb = -1;
    if (statvfs("/", &vfs) == 0)
        free_mb = (double)vfs.f_bavail * (double)vfs.f_frsize / 1048576.0;
    double temp = read_number("/sys/class/thermal/thermal_zone0/temp");
    ADD(",\"system\":{\"uptime\":%.0f,\"load\":%.2f,\"cores\":%ld,\"temp\":%.1f,\"free_mb\":%.0f}}",
        read_number("/proc/uptime"), read_number("/proc/loadavg"),
        sysconf(_SC_NPROCESSORS_ONLN), temp > 0 ? temp / 1000.0 : -1.0, free_mb);
    #undef ADD
    dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                "Cache-Control: no-store\r\nContent-Length: %zu\r\n\r\n%s", strlen(buf), buf);
}

/* ─── Self-update ────────────────────────────────────────────────────────
 * The public repository PA5DJ/rotorserver holds the released source. This
 * program only looks which version is there and leaves a request file;
 * systemd (n1mm_rotor_update.path, root) then runs selfupdate.sh, which
 * reports its progress in UPDATE_PROGRESS as "<percent> <step>" or
 * "failed <reason>". */
#define UPDATE_URL       "https://raw.githubusercontent.com/PA5DJ/rotorserver/main"
#define UPDATE_REQUEST   "/etc/n1mm_rotor_server/update.request"
#define UPDATE_PROGRESS  "/run/n1mm_rotor_update"
#define UPDATE_UNIT      "/etc/systemd/system/n1mm_rotor_update.path"
#define UPDATE_EVERY     (6 * 3600)
#define UPDATE_RETRY     1800
static pthread_mutex_t g_upd_lock = PTHREAD_MUTEX_INITIALIZER;
static char            g_upd_newest[16];   /* "" = not known yet */
static time_t          g_upd_checked;      /* last successful check */

/* a > b for version numbers like 2.17.0 */
static int version_newer(const char *a, const char *b)
{
    int x[3] = {0,0,0}, y[3] = {0,0,0};
    sscanf(a, "%d.%d.%d", &x[0], &x[1], &x[2]);
    sscanf(b, "%d.%d.%d", &y[0], &y[1], &y[2]);
    for (int i = 0; i < 3; i++) if (x[i] != y[i]) return x[i] > y[i];
    return 0;
}

/* Look up the released version. Returns 0 on success. */
static int update_check(void)
{
    const char *env = getenv("ROTOR_UPDATE_URL");   /* for tests */
    char url[256], cmd[400];
    shq(env && env[0] ? env : UPDATE_URL, url, sizeof(url));
    snprintf(cmd, sizeof(cmd), "curl -fsSL --max-time 20 -r 0-16383 '%s/n1mm_rotor_web.c' 2>/dev/null", url);
    FILE *p = popen(cmd, "r");
    if (!p) return -1;
    char line[512], v[16] = "";
    while (fgets(line, sizeof(line), p))
        if (!v[0]) sscanf(line, "#define VERSION \"%15[0-9.]\"", v);
    pclose(p);
    if (!v[0]) return -1;
    pthread_mutex_lock(&g_upd_lock);
    int news = strcmp(g_upd_newest, v) != 0 && version_newer(v, VERSION);
    snprintf(g_upd_newest, sizeof(g_upd_newest), "%s", v);
    g_upd_checked = time(NULL);
    pthread_mutex_unlock(&g_upd_lock);
    if (news) web_log("Update: version %s is available (installed: %s)", v, VERSION);
    return 0;
}

static void *update_thread(void *arg)
{
    (void)arg;
    int wait = 20;                       /* let the network settle after start-up */
    while (g_running) {
        for (int s = 0; s < wait && g_running; s++) sleep(1);
        if (g_running) wait = update_check() == 0 ? UPDATE_EVERY : UPDATE_RETRY;
    }
    return NULL;
}

/* GET /api/update[?check=1] — versions and the progress of a running update.
 * Public: the page follows the progress while this program restarts.
 * check=1 (admin) asks GitHub now. */
static void api_update_get(int fd, const char *req, const char *query)
{
    int checked_ok = 1;
    if (strstr(query, "check=1") && token_role(http_bearer(req)) >= 2)
        checked_ok = update_check() == 0;

    int percent = 0, failed = 0; char step[160] = "";
    struct stat sb;
    if (stat(UPDATE_REQUEST, &sb) == 0) {
        percent = 1; snprintf(step, sizeof(step), "Starting");
        if (time(NULL) - sb.st_mtime > 30) {
            failed = 1; snprintf(step, sizeof(step), "The updater did not start");
        }
    } else {
        FILE *f = fopen(UPDATE_PROGRESS, "r");
        char line[200] = "";
        if (f) { if (!fgets(line, sizeof(line), f)) line[0] = '\0'; fclose(f); }
        line[strcspn(line, "\r\n")] = '\0';
        char *sp = strchr(line, ' ');
        if (sp) snprintf(step, sizeof(step), "%.150s", sp + 1);
        if (!strncmp(line, "failed", 6)) failed = 1;
        else percent = atoi(line);
    }
    char newest[16]; long long when;
    pthread_mutex_lock(&g_upd_lock);
    snprintf(newest, sizeof(newest), "%s", g_upd_newest);
    when = (long long)g_upd_checked;
    pthread_mutex_unlock(&g_upd_lock);
    char esc[320]; json_escape(step, esc, sizeof(esc));
    char buf[700];
    int len = snprintf(buf, sizeof(buf),
        "{\"version\":\"%s\",\"newest\":\"%s\",\"available\":%s,\"possible\":%s,"
        "\"checked\":%lld,\"check_ok\":%s,\"percent\":%d,\"step\":\"%s\",\"failed\":%s}",
        VERSION, newest, newest[0] && version_newer(newest, VERSION) ? "true" : "false",
        access(UPDATE_UNIT, F_OK) == 0 ? "true" : "false", when,
        checked_ok ? "true" : "false", percent, esc, failed ? "true" : "false");
    dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                "Cache-Control: no-store\r\nContent-Length: %d\r\n\r\n%s", len, buf);
}

/* POST /api/update — install the newest version (admin) */
static void api_update_start(int fd, const char *req)
{
    if (token_role(http_bearer(req)) < 2) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    const char *err = NULL;
    pthread_mutex_lock(&g_state_lock);
    for (int i = 0; i < g_num_rotors; i++)
        if (g_rotors[i].moving) err = "A rotor is turning. Wait until it has stopped.";
    pthread_mutex_unlock(&g_state_lock);
    if (!err && access(UPDATE_UNIT, F_OK) != 0)
        err = "The updater is not installed. Run update.sh once by hand.";
    if (!err) {
        FILE *f = fopen(UPDATE_REQUEST, "w");
        if (f) fclose(f); else err = "Cannot write the update request.";
    }
    if (err) {
        dprintf(fd,"HTTP/1.1 409 Conflict\r\nContent-Type: text/plain\r\n"
                   "Content-Length: %zu\r\n\r\n%s", strlen(err), err);
        return;
    }
    web_log("Update: started from the web interface");
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
               "Content-Length: 8\r\n\r\n{\"ok\":1}");
}

/* ─── Reset to defaults ──────────────────────────────────────────────────
 * Like the update: a request file, systemd (n1mm_rotor_reset.path, root) runs
 * factory-reset.sh. Admin only, and the body must hold {"confirm":"RESET"}. */
#define RESET_REQUEST    "/etc/n1mm_rotor_server/reset.request"
#define RESET_UNIT       "/etc/systemd/system/n1mm_rotor_reset.path"
#define SETUP_WIZARD     "/usr/local/lib/rotor-setup/rotor_setup.py"   /* SD card image */
static void api_reset(int fd, const char *req)
{
    if (token_role(http_bearer(req)) < 2) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    char confirm[16] = "";
    const char *body = http_body(req), *err = NULL;
    if (body) json_field_s(body, "confirm", confirm, sizeof(confirm));
    pthread_mutex_lock(&g_state_lock);
    for (int i = 0; i < g_num_rotors; i++)
        if (g_rotors[i].moving) err = "A rotor is turning. Wait until it has stopped.";
    pthread_mutex_unlock(&g_state_lock);
    if (strcmp(confirm, "RESET"))
        err = "The reset was not confirmed.";
    else if (!err && access(RESET_UNIT, F_OK) != 0)
        err = "The reset is not installed on this machine. Run update.sh once by hand.";
    if (!err) {
        FILE *f = fopen(RESET_REQUEST, "w");
        if (f) fclose(f); else err = "Cannot write the reset request.";
    }
    if (err) {
        dprintf(fd,"HTTP/1.1 409 Conflict\r\nContent-Type: text/plain\r\n"
                   "Content-Length: %zu\r\n\r\n%s", strlen(err), err);
        return;
    }
    char buf[40];
    int len = snprintf(buf, sizeof(buf), "{\"ok\":1,\"wizard\":%d}", access(SETUP_WIZARD, F_OK) == 0);
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
               "Content-Length: %d\r\n\r\n%s", len, buf);
}

/* GET /api/prop?mhz=14.10 — served strictly from the prefetch buffer */
static void api_prop(int fd, const char *query)
{
    if (!g_cfg.prop_enabled) {
        dprintf(fd,"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n"); return;
    }
    double mhz = 0;
    const char *m = query ? strstr(query, "mhz=") : NULL;
    if (m) mhz = atof(m + 4);
    if (mhz < 1.0 || mhz > 60.0) {
        dprintf(fd,"HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n"); return;
    }

    unsigned char *data = NULL; size_t len = 0; char lengths[64] = "";
    pthread_mutex_lock(&g_prop_lock);
    for (int i = 0; i < PROP_CACHE_MAX; i++) {
        PropEntry *e = &g_prop[i];
        if (e->mhz > 0 && fabs(e->mhz - mhz) < 0.01 && e->data) {
            data = malloc(e->len);
            if (data) { memcpy(data, e->data, e->len); len = e->len; }
            snprintf(lengths, sizeof(lengths), "%s", e->lengths);
            break;
        }
    }
    pthread_mutex_unlock(&g_prop_lock);

    if (!data) {
        /* Not prefetched yet (just booted, or band just configured) —
         * the client retries in a minute; prop_thread fills the buffer. */
        dprintf(fd,"HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\n"
                   "Access-Control-Allow-Origin: *\r\n\r\n");
        return;
    }

    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\n"
        "Content-Length: %zu\r\nAccess-Control-Allow-Origin: *\r\n"
        "Cache-Control: max-age=300\r\n"
        "X-2Z-Lengths: %s\r\nX-Prop-Size: %dx%d\r\n\r\n",
        len, lengths, PROP_W, PROP_H);
    send(fd, data, len, MSG_NOSIGNAL);
    free(data);
}

/* ─── Ready-made overlay disc for the clients ────────────────────────────
 * GET /api/prop/disc?rotor=<name>[&band=20m][&size=N]
 * The same pipeline as app.js (propStyleGrid + propBoxBlur + propBuildDisc),
 * done here so a client (Windows) only has to draw a picture: inflate the
 * prefetched day map, clean it up, blur the coverage, re-project it to an
 * azimuthal-equidistant disc around the station (wind_lat/wind_lon, north
 * up, rim = antipode) and send it as a 32-bit top-down BMP with straight
 * (non-premultiplied) alpha, BGRA. X-Prop-Band names the band shown,
 * X-Prop-Bands lists all bands of the rotor (multi-band antenna: the client
 * cycles through them with ?band=).
 * 404 = no overlay for this rotor or overlay disabled, 503 = not prefetched. */
#define DISC_BLUR 4    /* coverage blur radius in map px (PROP_BLUR in app.js) */

static void url_decode(const char *in, size_t inlen, char *out, size_t outsz)
{
    size_t o = 0;
    for (size_t i = 0; i < inlen && o + 1 < outsz; i++) {
        if (in[i] == '%' && i + 2 < inlen && isxdigit((unsigned char)in[i+1]) &&
            isxdigit((unsigned char)in[i+2])) {
            char h[3] = { in[i+1], in[i+2], 0 };
            out[o++] = (char)strtol(h, NULL, 16); i += 2;
        } else out[o++] = in[i] == '+' ? ' ' : in[i];
    }
    out[o] = '\0';
}

/* Value of query parameter `key` (URL-decoded) — 0 if absent */
static int query_param(const char *q, const char *key, char *out, size_t outsz)
{
    size_t kl = strlen(key);
    for (const char *p = q; p && *p; ) {
        if (!strncmp(p, key, kl) && p[kl] == '=') {
            const char *v = p + kl + 1, *e = strchr(v, '&');
            url_decode(v, e ? (size_t)(e - v) : strlen(v), out, outsz);
            return 1;
        }
        p = strchr(p, '&'); if (p) p++;
    }
    return 0;
}

/* Separable box blur on premultiplied RGBA floats; x wraps, y clamps */
static void disc_box_blur(float *buf, float *tmp, int w, int h, int rad)
{
    const float win = (float)(2 * rad + 1);
    for (int y = 0; y < h; y++) {
        const int row = y * w;
        for (int k = 0; k < 4; k++) {
            float sum = 0;
            for (int i = -rad; i <= rad; i++) sum += buf[(row + ((i % w) + w) % w) * 4 + k];
            for (int x = 0; x < w; x++) {
                tmp[(row + x) * 4 + k] = sum / win;
                sum += buf[(row + (x + rad + 1) % w) * 4 + k]
                     - buf[(row + ((x - rad) % w + w) % w) * 4 + k];
            }
        }
    }
    for (int x = 0; x < w; x++) {
        for (int k = 0; k < 4; k++) {
            float sum = 0;
            for (int i = -rad; i <= rad; i++) {
                int yy = i < 0 ? 0 : (i > h - 1 ? h - 1 : i);
                sum += tmp[(yy * w + x) * 4 + k];
            }
            for (int y = 0; y < h; y++) {
                buf[(y * w + x) * 4 + k] = sum / win;
                int ya = y + rad + 1 > h - 1 ? h - 1 : y + rad + 1;
                int yr = y - rad < 0 ? 0 : y - rad;
                sum += tmp[(ya * w + x) * 4 + k] - tmp[(yr * w + x) * 4 + k];
            }
        }
    }
}

/* RGB565 BMP -> styled RGBA (straight alpha). Returns malloc'd w*h*4 or NULL.
 * withmap=0 (?map=0): coverage only, no coastlines — for clients that draw
 * their own azimuthal world map under the disc (Windows client v1.7+). */
static unsigned char *disc_style_map(const unsigned char *b, size_t blen, int *pw, int *ph,
                                     int withmap)
{
    if (blen < 122 || b[0] != 'B' || b[1] != 'M') return NULL;
    uint32_t off = b[10] | b[11] << 8 | b[12] << 16 | (uint32_t)b[13] << 24;
    int32_t  w   = (int32_t)(b[18] | b[19] << 8 | b[20] << 16 | (uint32_t)b[21] << 24);
    int32_t  h   = (int32_t)(b[22] | b[23] << 8 | b[24] << 16 | (uint32_t)b[25] << 24);
    int topdown = h < 0; if (topdown) h = -h;
    if (w <= 0 || h <= 0 || w > 2048 || h > 1024) return NULL;
    size_t rowb = ((size_t)w * 2 + 3) & ~(size_t)3;
    if (off + rowb * (size_t)h > blen) return NULL;

    const int n = w * h;
    unsigned char *out   = malloc((size_t)n * 4);
    unsigned char *coast = calloc((size_t)n, 1);
    float *cov = calloc((size_t)n * 4, sizeof(float));   /* premultiplied */
    float *tmp = malloc((size_t)n * 4 * sizeof(float));
    if (!out || !coast || !cov || !tmp) { free(out); free(coast); free(cov); free(tmp); return NULL; }

    for (int y = 0; y < h; y++) {
        const unsigned char *src = b + off + (size_t)(topdown ? y : h - 1 - y) * rowb;
        for (int x = 0; x < w; x++) {
            unsigned v = src[x*2] | src[x*2+1] << 8;
            float r = ((v >> 11) & 0x1F) * 255.0f / 31, g = ((v >> 5) & 0x3F) * 255.0f / 63,
                  bl = (v & 0x1F) * 255.0f / 31;
            float mx = fmaxf(r, fmaxf(g, bl)), mn = fminf(r, fminf(g, bl));
            int p = y * w + x;
            if (mx < 60) { coast[p] = 1; continue; }        /* coastline / border */
            if (mx - mn < 30) continue;                     /* grey = no propagation */
            float avg = (r + g + bl) / 3, a = fminf(255, (mx - mn - 30) * 8 + 110) / 255;
            float c[3] = { r, g, bl };
            for (int k = 0; k < 3; k++)                     /* saturation boost */
                cov[p*4+k] = fmaxf(0, fminf(255, avg + (c[k] - avg) * 1.8f)) * a;
            cov[p*4+3] = a;
        }
    }
    /* Coastline pixels: fill coverage from neighbours (no gaps in the blur) */
    for (int p = 0; p < n; p++) {
        if (!coast[p]) continue;
        int x = p % w, y = p / w, c = 0; float acc[4] = {0,0,0,0};
        int nb[4] = { y*w + (x+1)%w, y*w + (x+w-1)%w,
                      (y > 0 ? y-1 : 0)*w + x, (y < h-1 ? y+1 : h-1)*w + x };
        for (int j = 0; j < 4; j++)
            if (!coast[nb[j]]) { for (int k = 0; k < 4; k++) acc[k] += cov[nb[j]*4+k]; c++; }
        if (c) for (int k = 0; k < 4; k++) cov[p*4+k] = acc[k] / c;
    }
    disc_box_blur(cov, tmp, w, h, DISC_BLUR);
    disc_box_blur(cov, tmp, w, h, DISC_BLUR);
    for (int p = 0; p < n; p++) {
        float a = cov[p*4+3];
        if (a < 0.02f) { memset(out + p*4, 0, 4); continue; }
        for (int k = 0; k < 3; k++) out[p*4+k] = (unsigned char)fminf(255, cov[p*4+k] / a);
        out[p*4+3] = (unsigned char)(a * 255);
    }
    /* Sharp coastlines on top, thickened 1 px into (nearly) empty neighbours */
    if (withmap) {
        static const unsigned char CO[3] = { 96, 108, 126 };
        for (int p = 0; p < n; p++) {
            if (!coast[p]) continue;
            memcpy(out + p*4, CO, 3); out[p*4+3] = 235;
            int x = p % w, y = p / w;
            int nb[4] = { y*w + (x+1)%w, y*w + (x+w-1)%w,
                          (y > 0 ? y-1 : 0)*w + x, (y < h-1 ? y+1 : h-1)*w + x };
            for (int j = 0; j < 4; j++)
                if (!coast[nb[j]] && out[nb[j]*4+3] < 40) { memcpy(out + nb[j]*4, CO, 3); out[nb[j]*4+3] = 150; }
        }
    }
    free(coast); free(cov); free(tmp);
    *pw = w; *ph = h;
    return out;
}

/* Styled equirectangular map -> azimuthal-equidistant disc, BGRA, bilinear */
static void disc_project(const unsigned char *src, int gw, int gh, unsigned char *dst,
                         int size, double lat0, double lon0)
{
    const double R = size / 2.0, p1 = lat0 * M_PI / 180, l1 = lon0 * M_PI / 180;
    const double sinp1 = sin(p1), cosp1 = cos(p1);
    for (int y = 0; y < size; y++) {
        for (int x = 0; x < size; x++) {
            unsigned char *d = dst + ((size_t)y * size + x) * 4;
            double dx = x - R + 0.5, dy = y - R + 0.5, rho = hypot(dx, dy) / R;
            if (rho > 1) { memset(d, 0, 4); continue; }
            double az = atan2(dx, -dy), c = rho * M_PI, sinc = sin(c), cosc = cos(c);
            double p2 = asin(sinp1 * cosc + cosp1 * sinc * cos(az));
            double l2 = l1 + atan2(sin(az) * sinc * cosp1, cosc - sinp1 * sin(p2));
            double fx = fmod(l2 * 180 / M_PI + 540, 360) / 360 * gw - 0.5;
            double fy = (90 - p2 * 180 / M_PI) / 180 * gh - 0.5;
            int x0 = (int)floor(fx), y0 = (int)floor(fy);
            double wx = fx - x0, wy = fy - y0;
            x0 = ((x0 % gw) + gw) % gw;
            int x1 = (x0 + 1) % gw;
            if (y0 < 0) y0 = 0; else if (y0 > gh - 1) y0 = gh - 1;
            int y1 = y0 + 1 > gh - 1 ? gh - 1 : y0 + 1;
            const unsigned char *s00 = src + ((size_t)y0*gw + x0)*4, *s10 = src + ((size_t)y0*gw + x1)*4,
                                *s01 = src + ((size_t)y1*gw + x0)*4, *s11 = src + ((size_t)y1*gw + x1)*4;
            double w00 = (1-wx)*(1-wy), w10 = wx*(1-wy), w01 = (1-wx)*wy, w11 = wx*wy;
            double v[4];
            for (int k = 0; k < 4; k++) v[k] = s00[k]*w00 + s10[k]*w10 + s01[k]*w01 + s11[k]*w11;
            d[0] = (unsigned char)(v[2] + 0.5); d[1] = (unsigned char)(v[1] + 0.5);   /* RGBA -> BGRA */
            d[2] = (unsigned char)(v[0] + 0.5); d[3] = (unsigned char)(v[3] + 0.5);
        }
    }
}

static void put32(unsigned char *o, uint32_t v)
{
    o[0] = (unsigned char)v; o[1] = (unsigned char)(v >> 8);
    o[2] = (unsigned char)(v >> 16); o[3] = (unsigned char)(v >> 24);
}

static void api_prop_disc(int fd, const char *query)
{
    char rotor[64] = "", band[16] = "", sz[16] = "", mp[8] = "";
    query_param(query, "rotor", rotor, sizeof(rotor));
    query_param(query, "band",  band,  sizeof(band));
    int size = query_param(query, "size", sz, sizeof(sz)) ? atoi(sz) : 360;
    if (size < 64) size = 64; else if (size > 1024) size = 1024;
    /* ?map=0: coverage only (client renders its own world map) */
    int withmap = query_param(query, "map", mp, sizeof(mp)) ? atoi(mp) != 0 : 1;

    /* Band: ?band= when it is one of the rotor's bands, else its first band */
    double mhz = 0; char use[16] = "", all[64] = "";   /* all = valid bands, CSV */
    for (int i = 0; g_cfg.prop_enabled && i < g_cfg.num_rotors; i++) {
        if (strcmp(g_cfg.rotors[i].name, rotor)) continue;
        char tmp[64]; snprintf(tmp, sizeof(tmp), "%s", g_cfg.rotors[i].prop_band);
        char *sv = NULL;
        for (char *tok = strtok_r(tmp, ",", &sv); tok; tok = strtok_r(NULL, ",", &sv)) {
            while (*tok == ' ') tok++;
            double f = prop_band_mhz(tok);
            if (f <= 0) continue;
            size_t al = strlen(all);
            snprintf(all + al, sizeof(all) - al, "%s%s", al ? "," : "", tok);
            if (!mhz || !strcasecmp(tok, band)) { mhz = f; snprintf(use, sizeof(use), "%s", tok); }
        }
        break;
    }
    if (mhz <= 0) { dprintf(fd,"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n"); return; }

    unsigned char *data = NULL; size_t len = 0; char lengths[64] = "";
    pthread_mutex_lock(&g_prop_lock);
    for (int i = 0; i < PROP_CACHE_MAX; i++) {
        PropEntry *e = &g_prop[i];
        if (e->mhz > 0 && fabs(e->mhz - mhz) < 0.01 && e->data) {
            data = malloc(e->len);
            if (data) { memcpy(data, e->data, e->len); len = e->len; }
            snprintf(lengths, sizeof(lengths), "%s", e->lengths);
            break;
        }
    }
    pthread_mutex_unlock(&g_prop_lock);
    if (!data) { dprintf(fd,"HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\n\r\n"); return; }

    /* Day frame: first zlib stream (length = first X-2Z-Lengths value) */
    unsigned long dlen = strtoul(lengths, NULL, 10);
    if (!dlen || dlen > len) dlen = len;
    uLongf blen = (uLongf)PROP_W * PROP_H * 2 + 4096;
    unsigned char *bmp = malloc(blen);
    int w = 0, h = 0;
    unsigned char *styled = NULL;
    if (bmp && uncompress(bmp, &blen, data, (uLong)dlen) == Z_OK)
        styled = disc_style_map(bmp, blen, &w, &h, withmap);
    free(data); free(bmp);
    if (!styled) { dprintf(fd,"HTTP/1.1 500 Internal Server Error\r\nContent-Length: 0\r\n\r\n"); return; }

    size_t pix = (size_t)size * size * 4, total = 54 + pix;
    unsigned char *out = malloc(total);
    if (!out) { free(styled); dprintf(fd,"HTTP/1.1 500 Internal Server Error\r\nContent-Length: 0\r\n\r\n"); return; }
    memset(out, 0, 54);
    out[0] = 'B'; out[1] = 'M'; put32(out + 2, (uint32_t)total); put32(out + 10, 54);
    put32(out + 14, 40); put32(out + 18, (uint32_t)size);
    put32(out + 22, (uint32_t)-size);              /* negative height = top-down */
    out[26] = 1; out[28] = 32;                     /* 1 plane, 32 bpp, BI_RGB */
    put32(out + 34, (uint32_t)pix);
    disc_project(styled, w, h, out + 54, size, g_cfg.wind_lat, g_cfg.wind_lon);
    free(styled);

    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: image/bmp\r\nContent-Length: %zu\r\n"
        "Cache-Control: max-age=300\r\nX-Prop-Band: %s\r\nX-Prop-Bands: %s\r\n"
        "Connection: close\r\n\r\n", total, use, all);
    send(fd, out, total, MSG_NOSIGNAL);
    free(out);
}

/* ─── Server log tail → SSE ──────────────────────────────────────────────── */
static void *log_tail_thread(void *arg)
{
    (void)arg;
    FILE *f      = NULL;
    long  offset = 0;

    while (g_running) {
        usleep(1000000); /* check every 1 s */

        if (!g_cfg.logfile[0]) continue;

        /* (Re)open file */
        if (!f) {
            f = fopen(g_cfg.logfile, "r");
            if (!f) continue;
            fseek(f, 0, SEEK_END);
            offset = ftell(f);
        }

        /* Detect truncation (log cleared) */
        fseek(f, 0, SEEK_END);
        long end = ftell(f);
        if (end < offset) {
            fclose(f);
            f = fopen(g_cfg.logfile, "r");
            if (!f) { offset = 0; continue; }
            fseek(f, 0, SEEK_END);
            offset = ftell(f);
            end    = offset;
        }
        if (end <= offset) continue;

        /* Read and broadcast new lines */
        fseek(f, offset, SEEK_SET);
        char line[1024];
        while (fgets(line, sizeof(line), f)) {
            size_t len = strlen(line);
            if (len > 0 && line[len-1] == '\n') line[--len] = '\0';
            if (len == 0) continue;
            char esc[2048]; json_escape(line, esc, sizeof(esc));
            char data[2060];
            snprintf(data, sizeof(data), "{\"line\":\"%s\"}", esc);
            sse_broadcast("log", data);
        }
        offset = ftell(f);
    }
    if (f) fclose(f);
    return NULL;
}

/* GET /api/log?lines=N — last N lines of the server log file */
/* Helper: append one JSON-escaped log line to output buffer.
   Grows *out / *cap as needed.  Returns 0 on alloc failure. */
static int log_json_append(char **out, size_t *pos, size_t *cap,
                           const char *ln, int *first)
{
    size_t need = strlen(ln) * 2 + 8;   /* worst-case escaping */
    if (*pos + need > *cap) {
        size_t ncap = *cap + need + 65536;
        char *tmp = realloc(*out, ncap);
        if (!tmp) return 0;
        *out = tmp; *cap = ncap;
    }
    if (!*first) (*out)[(*pos)++] = ',';
    *first = 0;
    (*out)[(*pos)++] = '"';
    for (const char *p = ln; *p; p++) {
        unsigned char c = (unsigned char)*p;
        if      (c == '"')  { (*out)[(*pos)++]='\\'; (*out)[(*pos)++]='"';  }
        else if (c == '\\') { (*out)[(*pos)++]='\\'; (*out)[(*pos)++]='\\'; }
        else if (c < 0x20)  { /* skip control chars */ }
        else                  (*out)[(*pos)++] = (char)c;
    }
    (*out)[(*pos)++] = '"';
    return 1;
}

/* GET /api/log  — two modes:
   ?since=<unix>  return all lines with timestamp >= since (up to 50 000)
   ?lines=N       return last N lines (ring-buffer, default 1000, max 50 000) */
static void api_log_get(int fd, const char *req)
{
    if (auth_configured() && token_role(http_bearer(req)) < 0) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    if (!g_cfg.logfile[0]) {
        dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                    "Access-Control-Allow-Origin: *\r\nContent-Length: 2\r\n\r\n[]");
        return;
    }
    FILE *f = fopen(g_cfg.logfile, "r");
    if (!f) {
        dprintf(fd, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
                    "Access-Control-Allow-Origin: *\r\nContent-Length: 2\r\n\r\n[]");
        return;
    }

    char  *out   = malloc(131072); /* 128 KB start, grows as needed */
    size_t pos   = 0, cap = 131072;
    if (!out) { fclose(f);
        dprintf(fd,"HTTP/1.1 500 Internal Server Error\r\nContent-Length: 0\r\n\r\n"); return; }

    out[pos++] = '[';
    int first = 1;

    /* Parse ?since= */
    const char *ss = strstr(req, "since=");
    if (ss) {
        /* Mode 1: return all lines with ts >= since */
        time_t since = (time_t)atoll(ss + 6);
        /* "[YYYY-MM-DD HH:MM:SS]" sorts as a string: compare against since
           as text instead of a mktime() per line (log can be very large) */
        struct tm st;
        localtime_r(&since, &st);
        char sincestr[32];
        strftime(sincestr, sizeof(sincestr), "[%Y-%m-%d %H:%M:%S]", &st);
        int nfound = 0;
        char buf[2048];
        while (fgets(buf, sizeof(buf), f) && nfound < 50000) {
            size_t len = strlen(buf);
            if (len > 0 && buf[len-1] == '\n') buf[--len] = '\0';
            if (len == 0) continue;
            if (buf[0] != '[' || strncmp(buf, sincestr, 21) < 0) continue;
            if (!log_json_append(&out, &pos, &cap, buf, &first)) break;
            nfound++;
        }
    } else {
        /* Mode 2: ring-buffer — last N lines */
        int nlines = 1000;
        const char *ls = strstr(req, "lines=");
        if (ls) nlines = atoi(ls + 6);
        if (nlines < 1)     nlines = 1;
        if (nlines > 50000) nlines = 50000;

        char **ring = calloc((size_t)nlines, sizeof(char *));
        if (!ring) { free(out); fclose(f);
            dprintf(fd,"HTTP/1.1 500 Internal Server Error\r\nContent-Length: 0\r\n\r\n"); return; }

        int idx = 0, total = 0;
        char buf[2048];
        while (fgets(buf, sizeof(buf), f)) {
            size_t len = strlen(buf);
            if (len > 0 && buf[len-1] == '\n') buf[--len] = '\0';
            if (len == 0) continue;
            free(ring[idx % nlines]);
            ring[idx % nlines] = strdup(buf);
            idx++; total++;
        }

        int actual = total < nlines ? total : nlines;
        int start  = total > nlines ? (idx % nlines) : 0;
        for (int i = 0; i < actual; i++) {
            char *ln = ring[(start + i) % nlines];
            if (!ln) continue;
            if (!log_json_append(&out, &pos, &cap, ln, &first)) break;
        }
        for (int i = 0; i < nlines; i++) free(ring[i]);
        free(ring);
    }
    fclose(f);

    if (pos + 4 > cap) { /* ensure room for closing bracket */
        char *tmp = realloc(out, cap + 4);
        if (tmp) { out = tmp; cap += 4; }
    }
    out[pos++] = ']';

    dprintf(fd,
        "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n"
        "Access-Control-Allow-Origin: *\r\nContent-Length: %zu\r\n\r\n", pos);
    send(fd, out, pos, MSG_NOSIGNAL);
    free(out);
}

/* POST /api/log/clear — truncate log file (admin auth required) */
static void api_log_clear(int fd, const char *req)
{
    int role = token_role(http_bearer(req));
    if (role < 1 || (role == 1 && !g_cfg.perm_mgr_logclear)) {
        dprintf(fd,"HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n"); return;
    }
    if (g_cfg.logfile[0]) {
        FILE *f = fopen(g_cfg.logfile, "w");
        if (f) fclose(f);
    }
    dprintf(fd,"HTTP/1.1 200 OK\r\nContent-Length: 8\r\nAccess-Control-Allow-Origin: *\r\n\r\n{\"ok\":1}");
}

#define HTTP_BUF_SIZE 65536
typedef struct { int fd; char req[HTTP_BUF_SIZE]; } ConnArg;
static void *http_conn_thread(void *arg)
{
    ConnArg *ca = (ConnArg *)arg;
    int fd = ca->fd;
    char *req = ca->req;

    /* Parse method and path */
    char method[8]="", path[256]="";
    sscanf(req, "%7s %255s", method, path);

    /* Strip query string */
    char *qs = strchr(path,'?'); if (qs) *qs='\0';

    /* GOTO/STOP access control lives in api_goto/api_stop (role-based) */

    if (!strcmp(path,"/") || !strcmp(path,"")) {
        /* Redirect to index.html, keeping any query string (deep links like ?tab=map&view=satellite).
         * qs still points at the stripped '?' inside path; no CRLF risk — sscanf %s stops at whitespace. */
        if (qs) *qs = '?';
        dprintf(fd,"HTTP/1.1 302 Found\r\nLocation: /index.html%s\r\nContent-Length: 0\r\n\r\n", qs ? qs : "");
    } else if (!strcmp(path,"/api/events") && !strcmp(method,"GET")) {
        SseArg *sa = malloc(sizeof(SseArg)); sa->fd = fd;
        snprintf(sa->tok, sizeof(sa->tok), "%s", http_bearer(req));
        pthread_t t; pthread_attr_t attr;
        pthread_attr_init(&attr); pthread_attr_setdetachstate(&attr,PTHREAD_CREATE_DETACHED);
        pthread_create(&t,&attr,sse_client_thread,sa);
        pthread_attr_destroy(&attr);
        free(ca); return NULL; /* fd ownership transferred */
    } else if (!strcmp(path,"/api/status")  && !strcmp(method,"GET"))  {
        api_status(fd);
    } else if (!strcmp(path,"/api/rotors")  && !strcmp(method,"GET"))  {
        api_rotors(fd);
    } else if (!strcmp(path,"/api/prop")      && !strcmp(method,"GET"))  {
        api_prop(fd, qs ? qs + 1 : "");
    } else if (!strcmp(path,"/api/prop/disc") && !strcmp(method,"GET"))  {
        api_prop_disc(fd, qs ? qs + 1 : "");
    } else if (!strcmp(path,"/api/prop/status") && !strcmp(method,"GET")) {
        api_prop_status(fd);
    } else if (!strcmp(path,"/api/health")    && !strcmp(method,"GET"))  {
        api_health(fd, req);
    } else if (!strcmp(path,"/api/update")    && !strcmp(method,"GET"))  {
        api_update_get(fd, req, qs ? qs + 1 : "");
    } else if (!strcmp(path,"/api/update")    && !strcmp(method,"POST")) {
        api_update_start(fd, req);
    } else if (!strcmp(path,"/api/reset")     && !strcmp(method,"POST")) {
        api_reset(fd, req);
    } else if (!strcmp(path,"/api/hist")      && !strcmp(method,"GET"))  {
        api_hist(fd);
    } else if (!strcmp(path,"/api/hist-meteo") && !strcmp(method,"GET")) {
        api_hist_meteo(fd);
    } else if (!strcmp(path,"/api/config")  && !strcmp(method,"GET"))  {
        api_get_config(fd);
    } else if (!strcmp(path,"/api/config")  && !strcmp(method,"POST")) {
        api_post_config(fd, req);
    } else if (!strcmp(path,"/api/devices") && !strcmp(method,"GET"))  {
        api_devices(fd, req);
    } else if (!strcmp(path,"/api/restart") && !strcmp(method,"POST")) {
        api_restart(fd, req);
    } else if (!strcmp(path,"/api/login")   && !strcmp(method,"POST")) {
        api_login(fd, http_body(req));
    } else if (!strcmp(path,"/api/heartbeat") && !strcmp(method,"POST")) {
        api_heartbeat(fd, req);
    } else if (!strcmp(path,"/api/goto")    && !strcmp(method,"POST")) {
        api_goto(fd, req);
    } else if (!strcmp(path,"/api/stop")    && !strcmp(method,"POST")) {
        api_stop(fd, req);
    } else if (!strcmp(path,"/api/storm")    && !strcmp(method,"POST")) {
        api_storm(fd, req);
    } else if (!strcmp(path,"/api/users") && !strcmp(method,"GET")) {
        api_users(fd, req, 0);
    } else if (!strcmp(path,"/api/users") && !strcmp(method,"POST")) {
        api_users(fd, req, 1);
    } else if (!strcmp(path,"/api/smtp-test") && !strcmp(method,"POST")) {
        api_smtp_test(fd, req);
    } else if (!strcmp(path,"/api/change-password") && !strcmp(method,"POST")) {
        api_change_password(fd, req);
    } else if (!strcmp(path,"/api/forgot-password") && !strcmp(method,"POST")) {
        api_forgot_password(fd, req);
    } else if (!strcmp(path,"/api/log")       && !strcmp(method,"GET"))  {
        api_log_get(fd, req);
    } else if (!strcmp(path,"/api/log/clear") && !strcmp(method,"POST")) {
        api_log_clear(fd, req);
    } else if (!strcmp(path,"/api/reboot")   && !strcmp(method,"POST")) {
        api_reboot(fd, req);
    } else if (!strcmp(path,"/api/shutdown") && !strcmp(method,"POST")) {
        api_shutdown(fd, req);
    } else if (!strncmp(path,"/",1) && strcmp(method,"GET")==0) {
        serve_file(fd, path);
    } else {
        dprintf(fd,"HTTP/1.1 405 Method Not Allowed\r\nContent-Length: 0\r\n\r\n");
    }

    if (fd >= 0) close(fd);
    free(ca);
    return NULL;
}

static void *http_thread(void *arg)
{
    (void)arg;
    int srv = socket(AF_INET,SOCK_STREAM,0);
    if (srv < 0) { perror("socket"); return NULL; }
    int opt=1; setsockopt(srv,SOL_SOCKET,SO_REUSEADDR,&opt,sizeof(opt));
    struct sockaddr_in sa; memset(&sa,0,sizeof(sa));
    sa.sin_family=AF_INET; sa.sin_addr.s_addr=INADDR_ANY;
    sa.sin_port=htons((uint16_t)g_cfg.web_port);
    if (bind(srv,(struct sockaddr *)&sa,sizeof(sa))<0) {
        perror("bind"); close(srv); return NULL;
    }
    listen(srv,16);
    fprintf(stdout,"Web interface listening on port %d\n",g_cfg.web_port);
    fflush(stdout);

    while (g_running) {
        struct timeval tv={1,0};
        fd_set rfds; FD_ZERO(&rfds); FD_SET(srv,&rfds);
        if (select(srv+1,&rfds,NULL,NULL,&tv)<=0) continue;
        int cli=accept(srv,NULL,NULL);
        if (cli<0) continue;
        struct timeval rto={5,0};
        setsockopt(cli,SOL_SOCKET,SO_RCVTIMEO,&rto,sizeof(rto));
        ConnArg *ca=malloc(sizeof(ConnArg));
        ca->fd=cli;
        memset(ca->req,0,sizeof(ca->req));
        /* Read until we have headers + full body */
        int total = 0;
        int hsz   = 0;   /* offset of body start (end of headers) */
        int clen  = 0;   /* Content-Length from header */
        while (total < HTTP_BUF_SIZE - 1) {
            int n = (int)recv(cli, ca->req + total, HTTP_BUF_SIZE - 1 - total, 0);
            if (n <= 0) break;
            total += n; ca->req[total] = '\0';
            /* Locate end-of-headers if not yet found */
            if (!hsz) {
                char *hend = strstr(ca->req, "\r\n\r\n");
                if (hend) {
                    hsz = (int)(hend - ca->req) + 4;
                    /* Extract Content-Length */
                    char *cl = strcasestr(ca->req, "Content-Length:");
                    if (cl) clen = atoi(cl + 15);
                }
            }
            /* Stop once headers + full body are received */
            if (hsz && total >= hsz + clen) break;
        }
        pthread_t t; pthread_attr_t attr;
        pthread_attr_init(&attr);
        pthread_attr_setdetachstate(&attr,PTHREAD_CREATE_DETACHED);
        pthread_create(&t,&attr,http_conn_thread,ca);
        pthread_attr_destroy(&attr);
    }
    close(srv);
    return NULL;
}

/* ─── Signal handler ─────────────────────────────────────────────────────── */
static void sig_handler(int s) { (void)s; g_running = 0; }

/* ─── main ───────────────────────────────────────────────────────────────── */
int main(int argc, char *argv[])
{
    signal(SIGINT,  sig_handler);
    signal(SIGTERM, sig_handler);
    signal(SIGPIPE, SIG_IGN);

    const char *config = DEFAULT_CONFIG;
    for (int i=1;i<argc;i++) {
        if (!strcmp(argv[i],"--config") && i+1<argc) config=argv[++i];
    }

    cfg_read(config);
    tokens_load();       /* restore "remember me" logins across restarts  */
    prop_cache_load();   /* restore propagation maps — no refetch needed  */

    /* Init wind extended fields to NaN */
    g_wind.temp_c = g_wind.feels_like_c = g_wind.humidity_pct =
    g_wind.baro_hpa = g_wind.precip_mm = g_wind.uv_index = g_wind.solar_wm2 =
        (double)__builtin_nan("");

    pthread_t t_unix, t_http, t_sim, t_log, t_prop, t_upd;
    pthread_create(&t_unix, NULL, unix_rx_thread, NULL);
    pthread_create(&t_http, NULL, http_thread,    NULL);
    pthread_create(&t_sim,  NULL, sim_thread,     NULL);
    pthread_create(&t_log,  NULL, log_tail_thread, NULL);
    pthread_create(&t_prop, NULL, prop_thread,    NULL);
    pthread_create(&t_upd,  NULL, update_thread,  NULL);

    pthread_join(t_unix, NULL);
    pthread_join(t_http, NULL);
    return 0;
}
