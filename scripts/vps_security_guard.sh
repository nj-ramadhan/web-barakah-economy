#!/usr/bin/env bash
# ==============================================================================
# BAE VPS Security Hardening, Malware Cleanup & Auto-Watchdog Script (v2)
# Lokasi repo: scripts/vps_security_guard.sh
#
# Penggunaan:
#   chmod +x scripts/vps_security_guard.sh
#   sudo bash scripts/vps_security_guard.sh --install    # Update + Bersihkan + Harden + Cron
#   sudo bash scripts/vps_security_guard.sh --check      # Mode cron (deteksi & mitigasi otomatis)
#   sudo bash scripts/vps_security_guard.sh --harden-ssh # Opsional: nonaktifkan login password SSH
# ==============================================================================

set -u

TARGET_USER="${SUDO_USER:-galang}"
TARGET_HOME="$(eval echo "~${TARGET_USER}")"
PROJECT_DIR="${TARGET_HOME}/web-barakah-economy"
MEDIA_DIR="${PROJECT_DIR}/barakah_app/backend/media"
LOG_FILE="/var/log/bae-security-guard.log"
QUARANTINE_DIR="/var/quarantine/bae"
SCRIPT_INSTALL_PATH="/usr/local/bin/bae-security-guard.sh"

MODE="${1:---install}"

log() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $*"
    if [ "$MODE" != "--check" ] || [ -t 1 ]; then
        echo "$msg"
    fi
    echo "$msg" >> "$LOG_FILE" 2>/dev/null || true
}

require_root() {
    if [ "${EUID:-$(id -u)}" -ne 0 ]; then
        echo "Harap jalankan dengan sudo: sudo bash $0 $MODE"
        exit 1
    fi
}

quarantine_path() {
    local target="$1"
    if [ -e "$target" ] || [ -L "$target" ]; then
        log "ALERT: Ditemukan artefak berbahaya: $target"
        pkill -9 -f "$target" 2>/dev/null || true
        chattr -i -a -R "$target" 2>/dev/null || true
        chmod 000 "$target" 2>/dev/null || true
        local qname
        qname="$(date '+%Y%m%d_%H%M%S')_$(echo "$target" | tr '/' '_')"
        mv "$target" "${QUARANTINE_DIR}/${qname}" 2>/dev/null || rm -rf "$target"
        log "MITIGATED: $target dikarantina ke ${QUARANTINE_DIR}/${qname}"
    fi
}

cleanup_known_malware() {
    [ "$MODE" = "--install" ] && log "=== [1] Pemeriksaan & Pembersihan Malware Persisten (v2) ==="
    mkdir -p "$QUARANTINE_DIR"
    chmod 700 "$QUARANTINE_DIR"

    # 1a. Karantina seluruh file/folder backdoor yang pernah ditemukan
    local bad_paths=(
        "${TARGET_HOME}/.local/lib/.config"
        "/root/.local/lib/.config"
        "${TARGET_HOME}/.cache/.2f3a9c1e"
        "/root/.cache/.2f3a9c1e"
        "/tmp/.h"
        "/dev/shm/.guard"
        "/etc/systemd/system/accounts-socket.service"
        "/etc/accounts-socket"
        "/usr/local/libexec/accounts-socket"
        "/etc/systemd/system/terminate.service"
        "/etc/systemd/system/terminate.timer"
        "/usr/local/bin/terminate-engine"
        "/usr/local/bin/terminate-runner"
        "/usr/sbin/terminate"
    )
    local systemd_dirty=0
    for bp in "${bad_paths[@]}"; do
        if [ -e "$bp" ] || [ -L "$bp" ]; then
            if [[ "$bp" == /etc/systemd/system/* ]]; then
                local svc
                svc="$(basename "$bp")"
                systemctl stop "$svc" 2>/dev/null || true
                systemctl disable "$svc" 2>/dev/null || true
                systemd_dirty=1
            fi
            quarantine_path "$bp"
        fi
    done
    [ "$systemd_dirty" -eq 1 ] && systemctl daemon-reload 2>/dev/null || true

    # 1b. Hapus baris injeksi dari file startup shell
    local rc_files=(
        "${TARGET_HOME}/.bashrc"
        "${TARGET_HOME}/.profile"
        "${TARGET_HOME}/.bash_profile"
        "${TARGET_HOME}/.bash_logout"
        "/etc/profile"
        "/etc/bash.bashrc"
        "/root/.bashrc"
        "/root/.profile"
    )
    local rc_pattern='\.local/lib/\.config|\.2f3a9c1e|hook\.study-lab\.im|kraken-autoload'
    for rc in "${rc_files[@]}"; do
        if [ -f "$rc" ] && grep -qE "$rc_pattern" "$rc" 2>/dev/null; then
            cp "$rc" "${QUARANTINE_DIR}/$(basename "$rc").bak_$(date '+%Y%m%d_%H%M%S')" 2>/dev/null || true
            chattr -i -a "$rc" 2>/dev/null || true
            sed -i -E "\#${rc_pattern}#d" "$rc"
            log "MITIGATED: Baris injeksi malware dihapus dari $rc"
        fi
    done

    # 1c. Bersihkan crontab user target & root dari pola malware
    local cron_pattern='(\.local/lib/\.config|\.2f3a9c1e|__sp|hook\.study-lab\.im|kraken-autoload)'
    for cu in "$TARGET_USER" "root"; do
        if crontab -u "$cu" -l 2>/dev/null | grep -qE "$cron_pattern"; then
            crontab -u "$cu" -l 2>/dev/null | grep -vE "$cron_pattern" | crontab -u "$cu" -
            log "MITIGATED: Baris malware dihapus dari crontab user $cu"
        fi
    done

    # 1d. Pastikan SSH key "kraken" tidak muncul lagi & buka immutable jika dikunci ulang
    for ak in "${TARGET_HOME}/.ssh/authorized_keys" "/root/.ssh/authorized_keys"; do
        if [ -f "$ak" ] && grep -q "kraken" "$ak" 2>/dev/null; then
            local ak_dir
            ak_dir="$(dirname "$ak")"
            chattr -i -a "$ak_dir" "$ak" 2>/dev/null || true
            cp "$ak" "${QUARANTINE_DIR}/$(basename "$ak").bak_$(date '+%Y%m%d_%H%M%S')" 2>/dev/null || true
            sed -i '/kraken/d' "$ak"
            chmod 600 "$ak" 2>/dev/null || true
            log "MITIGATED: SSH key 'kraken' dihapus dari $ak"
        fi
    done

    # 1e. Pastikan domain C2 penyerang tetap diblokir di /etc/hosts
    if ! grep -q "hook.study-lab.im" /etc/hosts 2>/dev/null; then
        echo "127.0.0.1 hook.study-lab.im" >> /etc/hosts
        log "MITIGATED: hook.study-lab.im diblokir di /etc/hosts"
    fi

    # 1f. Hentikan proses mencurigakan & fileless miner (memfd / fake kworker)
    ps -eo pid,vsz,rss,cmd --no-headers | while read -r pid vsz rss cmd; do
        # Skip diri sendiri & proses grep
        [ "$pid" = "$$" ] && continue
        case "$cmd" in
            *bae-security-guard*|*grep*|*ps\ -eo*) continue ;;
        esac

        local is_bad=0
        if echo "$cmd" | grep -qE '(/tmp/\.|/dev/shm/|\.local/lib/\.config|\.2f3a9c1e|xmrig|kdevtmpfsi|kinsing|kraken-autoload|hook\.study-lab\.im|/usr/sbin/terminate|accounts-socket|base64 -d>/tmp/)'; then
            is_bad=1
        fi
        # Deteksi thread [kworker] palsu (kernel thread asli selalu VSZ=0 dan RSS=0)
        if [[ "$cmd" == \[kworker* ]] && { [ "${vsz:-0}" -gt 0 ] || [ "${rss:-0}" -gt 0 ]; }; then
            is_bad=1
        fi
        # Deteksi fileless binary memfd mencurigakan
        local exe_link
        exe_link=$(readlink "/proc/${pid}/exe" 2>/dev/null || true)
        if [[ "$exe_link" == /memfd:kworkerd* ]] || [[ "$exe_link" == /memfd:*deleted* && "$cmd" == redis-se* ]]; then
            is_bad=1
        fi

        if [ "$is_bad" -eq 1 ]; then
            log "ALERT: Menghentikan proses mencurigakan PID=$pid VSZ=$vsz RSS=$rss CMD=$cmd"
            kill -9 "$pid" 2>/dev/null || true
        fi
    done

    # 1g. Cek hidden executable di ~/.local/lib & ~/.cache
    for scan_dir in "${TARGET_HOME}/.local/lib" "${TARGET_HOME}/.cache" "/dev/shm"; do
        if [ -d "$scan_dir" ]; then
            find "$scan_dir" -maxdepth 2 -type f -executable -name ".*" 2>/dev/null | while read -r ef; do
                quarantine_path "$ef"
            done
        fi
    done

    # 1h. Deteksi & hapus permanen container backdoor (system-health-monitor / bind mount /:/host)
    if command -v docker >/dev/null 2>&1; then
        if docker ps -a --format '{{.Names}}' 2>/dev/null | grep -qx 'system-health-monitor'; then
            log "ALERT: Ditemukan container backdoor system-health-monitor — menghapus permanen..."
            docker rm -f system-health-monitor >/dev/null 2>&1 || true
            log "MITIGATED: Container system-health-monitor berhasil dihapus."
        fi
        docker ps -a --format '{{.ID}} {{.Names}}' 2>/dev/null | while read -r cid cname; do
            [ -z "$cid" ] && continue
            local mounts
            mounts=$(docker inspect "$cid" --format '{{range .Mounts}}{{.Source}}:{{.Destination}} {{end}}' 2>/dev/null || true)
            if echo "$mounts" | grep -q '/:/host'; then
                log "ALERT: Container mencurigakan mount /:/host ditemukan: $cname ($cid) — menghapus..."
                docker rm -f "$cid" >/dev/null 2>&1 || true
                log "MITIGATED: Container $cname berhasil dihapus."
            fi
        done
    fi
}

self_heal_services() {
    [ "$MODE" = "--install" ] && log "=== [2b] Self-Healing Docker, Nginx & PM2 ==="

    # Pastikan Docker & Nginx selalu aktif
    for svc in docker nginx; do
        if ! systemctl is-active --quiet "$svc" 2>/dev/null; then
            log "HEAL: Service $svc mati — mencoba restart..."
            systemctl restart "$svc" 2>/dev/null || true
        fi
    done

    # Auto-restart container Docker yang exited atau unhealthy
    if command -v docker >/dev/null 2>&1; then
        docker ps -a --filter "status=exited" --format '{{.Names}}' 2>/dev/null | while read -r cname; do
            case "$cname" in
                ""|system-health-monitor) continue ;;
            esac
            log "HEAL: Container exited terdeteksi ($cname) — menyalakan ulang..."
            docker start "$cname" >/dev/null 2>&1 || true
        done
        docker ps --filter "health=unhealthy" --format '{{.Names}}' 2>/dev/null | while read -r cname; do
            case "$cname" in
                ""|system-health-monitor) continue ;;
            esac
            log "HEAL: Container unhealthy terdeteksi ($cname) — restart..."
            docker restart "$cname" >/dev/null 2>&1 || true
        done
    fi

    # Auto-resurrect PM2 jika tidak ada proses online
    if command -v pm2 >/dev/null 2>&1 && [ -f "${TARGET_HOME}/.pm2/dump.pm2" ]; then
        local pm2_online
        pm2_online=$(su - "$TARGET_USER" -c "pm2 jlist 2>/dev/null" | grep -c '"status":"online"' 2>/dev/null || echo "0")
        if [ "${pm2_online:-0}" -eq 0 ]; then
            log "HEAL: Tidak ada proses PM2 online untuk $TARGET_USER — menjalankan pm2 resurrect..."
            su - "$TARGET_USER" -c "pm2 resurrect" >/dev/null 2>&1 || true
        fi
    fi
}

fix_media_permissions() {
    [ "$MODE" = "--install" ] && log "=== [2] Perbaikan Permission Folder Media (Cegah 403 Nginx) ==="
    if [ -d "$MEDIA_DIR" ]; then
        chmod o+x "$TARGET_HOME" "$PROJECT_DIR" "${PROJECT_DIR}/barakah_app" "${PROJECT_DIR}/barakah_app/backend" 2>/dev/null || true
        find "$MEDIA_DIR" -type d ! -perm 755 -exec chmod 755 {} + 2>/dev/null || true
        find "$MEDIA_DIR" -type f ! -perm 644 -exec chmod 644 {} + 2>/dev/null || true
        [ "$MODE" = "--install" ] && log "OK: Permission media/ dipastikan 755 (dir) / 644 (file)."
    fi
}

setup_firewall_and_fail2ban() {
    log "=== [3] Instalasi & Konfigurasi Proteksi Otomatis (UFW, Fail2Ban, Auto-Update) ==="
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y ufw fail2ban unattended-upgrades

    ufw default deny incoming
    ufw default allow outgoing
    ufw allow 22/tcp comment 'SSH'
    ufw allow 80/tcp comment 'HTTP'
    ufw allow 443/tcp comment 'HTTPS'
    ufw allow 1935/tcp comment 'RTMP OBS'
    ufw allow 8189/udp comment 'WebRTC MediaMTX'
    ufw --force enable
    log "OK: UFW Firewall aktif (22, 80, 443, 1935/tcp, 8189/udp)."

    cat > /etc/fail2ban/jail.d/bae-security.local <<'EOF'
[DEFAULT]
bantime  = 1d
findtime = 10m
maxretry = 4
ignoreip = 127.0.0.1/8 ::1

[sshd]
enabled  = true
port     = ssh
backend  = systemd
maxretry = 3
bantime  = 24h

[nginx-http-auth]
enabled  = true
EOF

    systemctl enable fail2ban
    systemctl restart fail2ban
    log "OK: Fail2Ban aktif & memantau SSH (3x gagal -> ban 24 jam)."

    systemctl enable unattended-upgrades 2>/dev/null || true
    systemctl start unattended-upgrades 2>/dev/null || true
    log "OK: Unattended Upgrades diaktifkan."
}

harden_ssh_if_requested() {
    log "=== Pemeriksaan Keamanan SSH ==="
    local auth_keys="${TARGET_HOME}/.ssh/authorized_keys"
    if [ ! -s "$auth_keys" ]; then
        echo "PERINGATAN: File $auth_keys kosong atau belum ada!"
        echo "Jangan matikan PasswordAuthentication sebelum SSH Key Anda terpasang, agar tidak terkunci."
        return 1
    fi

    cat > /etc/ssh/sshd_config.d/99-bae-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
X11Forwarding no
AllowTcpForwarding no
EOF

    if sshd -t; then
        systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true
        log "OK: SSH Hardening aktif (Root login & Password login dimatikan, hanya SSH Key)."
    else
        rm -f /etc/ssh/sshd_config.d/99-bae-hardening.conf
        log "ERROR: Validasi sshd gagal, perubahan dibatalkan demi keamanan."
        return 1
    fi
}

install_watchdog_cron() {
    log "=== [4] Memasang Watchdog Otomatis (Setiap 5 Menit) ==="
    cp "$0" "$SCRIPT_INSTALL_PATH"
    chmod 700 "$SCRIPT_INSTALL_PATH"

    cat > /etc/cron.d/bae-security-guard <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
*/5 * * * * root $SCRIPT_INSTALL_PATH --check >> $LOG_FILE 2>&1
EOF
    chmod 644 /etc/cron.d/bae-security-guard
    log "OK: Cron watchdog v2 aktif di /etc/cron.d/bae-security-guard (jalan otomatis tiap 5 menit)."
}

print_audit_summary() {
    echo ""
    echo "=============================================================="
    echo " AUDIT SINGKAT VPS (v2)"
    echo "=============================================================="
    echo "--- Crontab user ${TARGET_USER} ---"
    crontab -u "$TARGET_USER" -l 2>/dev/null || echo "(kosong)"
    echo ""
    echo "--- Top 5 Proses CPU ---"
    ps aux --sort=-%cpu | head -n 6
    echo ""
    echo "--- Status Fail2Ban SSH ---"
    fail2ban-client status sshd 2>/dev/null || echo "(belum berjalan)"
    echo ""
    echo "Log keamanan: $LOG_FILE"
    echo "Folder karantina: $QUARANTINE_DIR"
    echo "=============================================================="
}

require_root
touch "$LOG_FILE" && chmod 640 "$LOG_FILE"

case "$MODE" in
    --install)
        cleanup_known_malware
        fix_media_permissions
        self_heal_services
        if ! dpkg -s iptables-persistent >/dev/null 2>&1; then
            setup_firewall_and_fail2ban
        else
            log "INFO: iptables-persistent terdeteksi — melewati instalasi ulang UFW agar aturan DOCKER-USER tidak hilang."
        fi
        install_watchdog_cron
        print_audit_summary
        ;;
    --check)
        cleanup_known_malware
        fix_media_permissions
        self_heal_services
        ;;
    --harden-ssh)
        harden_ssh_if_requested
        ;;
    *)
        echo "Opsi tidak dikenal: $MODE"
        echo "Gunakan: --install | --check | --harden-ssh"
        exit 1
        ;;
esac
