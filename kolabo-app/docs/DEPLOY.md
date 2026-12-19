# Putting Kolabo on a VPS

## What you need first

| Need | Notes |
|---|---|
| A VPS | Ubuntu 24.04 (22.04 or Debian 12 also fine), 1 GB memory is enough |
| Root access | The IP address and the SSH password or key from your VPS provider |
| A web address | A domain with an `A` record pointing to the server's IP. No domain: use `<ip-with-dashes>.sslip.io`, for example `203-0-113-7.sslip.io` |
| Open ports | 80 and 443 must be allowed in the provider's firewall |
| GitHub access | The repository is private, so the server gets its own read-only key (step 2) |
| Email (optional) | Only for real emails. Without it, the super admin reads codes under "Emails" |

Never paste passwords or keys into a chat.

## 1. Sign in to the server

From your computer's terminal (your provider also has a browser console):

```bash
ssh root@YOUR_SERVER_IP
```

## 2. Let the server read your private repository

```bash
ssh-keygen -t ed25519 -f ~/.ssh/kolabo_deploy -N ""
cat ~/.ssh/kolabo_deploy.pub
```

Copy the printed line. On GitHub open the repository, then **Settings → Deploy keys → Add deploy key**,
paste it, leave "Allow write access" **off**, and save. Back on the server:

```bash
apt-get update && apt-get install -y git
GIT_SSH_COMMAND="ssh -i ~/.ssh/kolabo_deploy -o IdentitiesOnly=yes" git clone git@github.com:Sayed-Ahsan/kolabo-mvp.git /opt/kolabo
git -C /opt/kolabo config core.sshCommand "ssh -i /root/.ssh/kolabo_deploy -o IdentitiesOnly=yes"
```

The first time, SSH asks whether to trust github.com. Compare the fingerprint with
[GitHub's published ones](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints), then type `yes`.

## 3. Install and start

```bash
bash /opt/kolabo/kolabo-app/deploy/setup.sh YOUR_ADDRESS YOUR_EMAIL
cat /etc/kolabo.env
```

The last command shows the two passwords that were generated:

- `DEMO_PASSWORD`: for every sample business and creator
- `ADMIN_PASSWORD`: for the admin, at `https://YOUR_ADDRESS/admin`

## 4. Before the presentation

1. Sign in at `/admin`, open **Demo tools**, and start the sample data again. All dates become current.
2. Open two different browsers (or one normal and one private window): a business in one, a creator in the other.

| Sample account | Who |
|---|---|
| `chaa@kolabo.demo` | a business |
| `tasnia@kolabo.demo` | a creator (cash offers, minimum ৳3,000) |
| `samira@kolabo.demo` | a creator who also takes products |
| the email you gave in step 3 (or `admin@kolabo.demo`) | super admin |

A walk-through that shows the main idea: the business sends an offer, the creator accepts, the business pays
(simulated), Kolabo holds the money, the creator delivers, the business approves, the money is released.

## Later

| Task | Command (on the server, as root) |
|---|---|
| Update after a change is on GitHub | `bash /opt/kolabo/kolabo-app/deploy/update.sh` |
| See what the app is doing | `journalctl -u kolabo -n 50` |
| Restart | `systemctl restart kolabo` |
| Change settings (email, demo password) | edit `/etc/kolabo.env`, then restart |
| Forgot the admin password | set `ADMIN_PASSWORD` in `/etc/kolabo.env`, then `systemctl stop kolabo`, `cd /opt/kolabo/kolabo-app`, `set -a; . /etc/kolabo.env; set +a; runuser -u kolabo -- node server/app.js --reset-admin`, `systemctl start kolabo` |

Backups are written daily to `/var/lib/kolabo/backups` on the same server. Copy them elsewhere if the data starts to matter.

## Before real use

This is a demonstration. Payments are simulated. Holding other people's money in Bangladesh needs a
licensed payment partner and advice from a lawyer, and the privacy and terms text must be written properly.
