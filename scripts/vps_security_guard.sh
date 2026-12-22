#!/usr/bin/env bash
# ==============================================================================
# BAE VPS Security Hardening, Malware Cleanup & Auto-Watchdog Script
# Lokasi repo: scripts/vps_security_guard.sh
#
# Penggunaan:
#   chmod +x scripts/vps_security_guard.sh
#   sudo bash scripts/vps_security_guard.sh --install    # Bersihkan + Harden + Pasang Cron Watchdog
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
    echo "$msg"
    echo "$msg" >> "$LOG_FILE" 2>/dev/null || true
}

require_root() {
    if [ "${EUID:-$(id -u)}" -ne 0 ]; then
        echo "Harap jalankan dengan sudo: sudo bash $0 $MODE"
        exit 1
    fi
}

cleanup_known_malware() {
    log "=== [1] Pemeriksaan & Pembersihan Malware Persisten ==="
    mkdir -p "$QUARANTINE_DIR"
    chmod 700 "$QUARANTINE_DIR"

    # 1a. Cek & karantina file malware yang terdeteksi (.local/lib/.config)
    local bad_files=(
        "${TARGET_HOME}/.local/lib/.config"
        "/root/.local/lib/.config"
    )
    for bf in "${bad_files[@]}"; do
        if [ -e "$bf" ] || [ -L "$bf" ]; then
            log "ALERT: Ditemukan file mencurigakan: $bf"
            pkill -9 -f "$bf" 2>/dev/null || true
            local qname
            qname="$(date '+%Y%m%d_%H%M%S')_$(echo "$bf" | tr '/' '_')"
            chmod 000 "$bf" 2>/dev/null || true
            mv "$bf" "${QUARANTINE_DIR}/${qname}" 2>/dev/null || rm -f "$bf"
            log "MITIGATED: $bf dihentikan & dikarantina ke ${QUARANTINE_DIR}/${qname}"
        fi
    done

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
    for rc in "${rc_files[@]}"; do
        if [ -f "$rc" ] && grep -q "\.local/lib/\.config" "$rc" 2>/dev/null; then
            cp "$rc" "${QUARANTINE_DIR}/$(basename "$rc").bak_$(date '+%Y%m%d_%H%M%S')" 2>/dev/null || true
            sed -i '/\.local\/lib\/\.config/d' "$rc"
            log "MITIGATED: Baris injeksi .local/lib/.config dihapus dari $rc"
        fi
    done

    # 1c. Cek proses CPU tinggi mencurigakan dari /tmp, /dev/shm, atau .local/lib
    local suspect_pids
    suspect_pids=$(ps -eo pid,cmd --no-headers | grep -E '(/tmp/|/dev/shm/|\.local/lib/\.config|xmrig|kdevtmpfsi|kinsing)' | grep -v grep | awk '{print $1}' || true)
    if [ -n "$suspect_pids" ]; then
        for pid in $suspect_pids; do
            local pcmd
            pcmd=$(ps -p "$pid" -o cmd= 2>/dev/null || echo "unknown")
            log "ALERT: Menghentikan proses mencurigakan PID=$pid CMD=$pcmd"
            kill -9 "$pid" 2>/dev/null || true
        done
    fi

    # 1d. Cek file executable baru yang mencurigakan di /dev/shm & .local/lib
    if [ -d "${TARGET_HOME}/.local/lib" ]; then
        find "${TARGET_HOME}/.local/lib" -maxdepth 2 -type f -executable -name ".*" 2>/dev/null | while read -r ef; do
            log "ALERT: File hidden executable ditemukan: $ef"
            pkill -9 -f "$ef" 2>/dev/null || true
            chmod 000 "$ef" 2>/dev/null || true
            mv "$ef" "${QUARANTINE_DIR}/$(date '+%Y%m%d_%H%M%S')_$(basename "$ef")" 2>/dev/null || true
        done
    fi
}

fix_media_permissions() {
    log "=== [2] Perbaikan Permission Folder Media (Cegah 403 Nginx) ==="
    if [ -d "$MEDIA_DIR" ]; then
        # Pastikan Nginx (www-data) boleh melintasi parent directory
        chmod o+x "$TARGET_HOME" "$PROJECT_DIR" "${PROJECT_DIR}/barakah_app" "${PROJECT_DIR}/barakah_app/backend" 2>/dev/null || true
        find "$MEDIA_DIR" -type d ! -perm 755 -exec chmod 755 {} + 2>/dev/null || true
        find "$MEDIA_DIR" -type f ! -perm 644 -exec chmod 644 {} + 2>/dev/null || true
        log "OK: Permission media/ dipastikan 755 (dir) / 644 (file)."
    else
        log "INFO: Folder media tidak ditemukan di $MEDIA_DIR (dilewati)."
    fi
}

setup_firewall_and_fail2ban() {
    log "=== [3] Instalasi & Konfigurasi Proteksi Otomatis (UFW, Fail2Ban, Auto-Update) ==="
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y ufw fail2ban unattended-upgrades

    # UFW Firewall: Tutup semua port masuk kecuali yang diperlukan
    ufw default deny incoming
    ufw default allow outgoing
    ufw allow 22/tcp comment 'SSH'
    ufw allow 80/tcp comment 'HTTP'
    ufw allow 443/tcp comment 'HTTPS'
    ufw allow 1935/tcp comment 'RTMP OBS'
    ufw allow 8189/udp comment 'WebRTC MediaMTX'
    ufw --force enable
    log "OK: UFW Firewall aktif (22, 80, 443, 1935/tcp, 8189/udp)."

    # Fail2Ban: Blokir otomatis IP brute-force SSH & scanner Nginx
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

    # Aktifkan security patch otomatis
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
    log "=== [4] Memasang Watchdog Otomatis (Setiap 15 Menit) ==="
    cp "$0" "$SCRIPT_INSTALL_PATH"
    chmod 700 "$SCRIPT_INSTALL_PATH"

    cat > /etc/cron.d/bae-security-guard <<EOF
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/sbin:/bin:/usr/sbin:/usr/bin
*/15 * * * * root $SCRIPT_INSTALL_PATH --check >> $LOG_FILE 2>&1
EOF
    chmod 644 /etc/cron.d/bae-security-guard
    log "OK: Cron watchdog aktif di /etc/cron.d/bae-security-guard (jalan otomatis tiap 15 menit)."
}

print_audit_summary() {
    echo ""
    echo "=============================================================="
    echo " AUDIT SINGKAT VPS (Periksa jika ada yang asing!)"
    echo "=============================================================="
    echo "--- Crontab user ${TARGET_USER} ---"
    crontab -u "$TARGET_USER" -l 2>/dev/null || echo "(kosong)"
    echo ""
    echo "--- SSH authorized_keys user ${TARGET_USER} ---"
    cat "${TARGET_HOME}/.ssh/authorized_keys" 2>/dev/null || echo "(tidak ada)"
    echo ""
    echo "--- 5 Login SSH Terakhir ---"
    last -a | head -n 6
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
        setup_firewall_and_fail2ban
        install_watchdog_cron
        print_audit_summary
        ;;
    --check)
        cleanup_known_malware
        fix_media_permissions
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
