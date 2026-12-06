"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { User } from "@/types/user";
import { UserRole, checkRoles } from "@/types/roles";
import {
  FiCalendar,
  FiInfo,
  FiMail,
  FiPhone,
  FiUpload,
  FiTrash2,
  FiDownload,
  FiGithub,
  FiLinkedin,
} from "react-icons/fi";
import { RiContactsBook3Line } from "react-icons/ri";
import { IoOpenOutline } from "react-icons/io5";
import { getFirstAndLastName, logout } from "@/utils/userUtils";
import { useUser } from "@/context/UserContext";
import { deleteUserAction } from "@/actions/admin/user";
import { Alert, ConfirmDialog, ColorfulText, ToggleSwitch } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/Profile.module.css";

type FieldName = "alternativeEmail" | "phone" | "preferredContactMethod" | "github" | "linkedin";

interface ProfileClientProps {
  initialUser: User;
  initialHasCV: boolean;
  dict: Dictionary["profile"];
}

export default function ProfileClient({ initialUser, initialHasCV, dict }: ProfileClientProps) {
  const { setUser: setContextUser } = useUser();
  const [user, setUser] = useState<User>(initialUser);
  const [hasCV, setHasCV] = useState<boolean>(initialHasCV);
  const [cvLoading, setCvLoading] = useState<boolean>(false);
  const [calendarLoading, setCalendarLoading] = useState<boolean>(false);
  const [outlookSyncEnabled, setOutlookSyncEnabled] = useState<boolean>(
    initialUser?.outlookCalendarSync ?? false
  );
  const [outlookSyncLoading, setOutlookSyncLoading] = useState<boolean>(false);

  const [altEmailDraft, setAltEmailDraft] = useState<string>(initialUser?.alternativeEmail ?? "");
  const [phoneDraft, setPhoneDraft] = useState<string>(initialUser?.phone ?? "");
  const [preferredDraft, setPreferredDraft] = useState<string>(
    initialUser?.preferredContactMethod ?? "email"
  );
  const [githubDraft, setGithubDraft] = useState<string>(initialUser?.github ?? "");
  const [linkedinDraft, setLinkedinDraft] = useState<string>(initialUser?.linkedin ?? "");

  const [pendingChange, setPendingChange] = useState<{
    field: FieldName;
    value: string;
  } | null>(null);
  const [calendarData, setCalendarData] = useState<{
    addCalendarLink: string;
  } | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const isMember = checkRoles(user, [UserRole._MEMBER, UserRole._COORDINATOR, UserRole._ADMIN]);
  const hasOutlookSync = Boolean(isMember && user?.neiistEmail);

  const handleDeleteAccount = async () => {
    if (!user || deleteLoading) return;
    setDeleteLoading(true);

    try {
      const result = await deleteUserAction(user.istid);
      if (!result.success) throw new Error(result.message || dict.delete_account.error_failed);

      await logout();
    } catch (e: unknown) {
      Alert.error(e instanceof Error ? e.message : dict.delete_account.error_generic);
      setShowDeleteConfirm(false);
      setDeleteLoading(false);
    }
  };

  const resetDrafts = (target: User) => {
    setAltEmailDraft(target?.alternativeEmail ?? "");
    setPhoneDraft(target?.phone ?? "");
    setPreferredDraft(target?.preferredContactMethod ?? "email");
    setGithubDraft(target?.github ?? "");
    setLinkedinDraft(target?.linkedin ?? "");
  };

  useEffect(() => {
    resetDrafts(user);
    setCalendarData(null);
  }, [user]);

  const askConfirm = (field: FieldName, value: string) => {
    setPendingChange({ field, value });
    setShowConfirmDialog(true);
  };

  const handleBlur = (
    field: Extract<FieldName, "alternativeEmail" | "phone" | "github" | "linkedin">,
    value: string
  ) => {
    if (
      (field === "alternativeEmail" && value !== (user?.alternativeEmail ?? "")) ||
      (field === "phone" && value !== (user?.phone ?? "")) ||
      (field === "github" && value !== (user?.github ?? "")) ||
      (field === "linkedin" && value !== (user?.linkedin ?? ""))
    ) {
      askConfirm(field, value);
    }
  };

  const handlePreferredChange = (value: string) => {
    if (value !== (user?.preferredContactMethod ?? "email")) {
      setPreferredDraft(value);
      askConfirm("preferredContactMethod", value);
    }
  };

  const handleConfirmChange = async () => {
    if (!pendingChange || !user) return;
    setShowConfirmDialog(false);

    try {
      const { field } = pendingChange;
      const value = pendingChange.value.trim();

      if (field === "alternativeEmail" && value) {
        const res = await fetch("/api/user/verify-email/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ istid: user.istid, alternativeEmail: value }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || dict.errors.verify_email);
        }
        Alert.success(dict.verify_email_sent);
      } else {
        const res = await fetch(`/api/user/update/${user.istid}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ [field]: value }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || dict.errors.update);
        }
        Alert.success(dict.change_success);
      }

      const userRes = await fetch("/api/auth/userdata");
      if (userRes.ok) {
        const updated = await userRes.json();
        setUser(updated);
        setContextUser(updated);
      }
    } catch (e) {
      resetDrafts(user);
      Alert.error(e instanceof Error ? e.message : dict.errors.update_profile);
    } finally {
      setPendingChange(null);
    }
  };

  const getCalendarData = async () => {
    if (calendarData) return calendarData;
    if (!user?.istid) return null;
    let alertId: string | number = "";
    try {
      alertId = Alert.loading(dict.labels.loading);
      const response = await fetch(`/api/calendar/${user.istid}`);
      if (!response.ok) {
        throw new Error(dict.errors.fetch_calendar);
      }
      const data = await response.json();
      const links = {
        addCalendarLink: data.addCalendarLink,
      };
      setCalendarData(links);
      Alert.dismiss(alertId);
      return links;
    } catch (e) {
      Alert.dismiss(alertId);
      Alert.error(e instanceof Error ? e.message : dict.errors.get_calendar_link);
      return null;
    }
  };

  const handleAddCalendar = async () => {
    if (!user?.istid || calendarLoading) return;
    setCalendarLoading(true);

    try {
      const data = await getCalendarData();
      if (data?.addCalendarLink) {
        window.open(data.addCalendarLink, "_blank");
      }
    } finally {
      setCalendarLoading(false);
    }
  };

  const handleToggleOutlookSync = async (enabled: boolean) => {
    if (!user?.istid || !user?.neiistEmail || outlookSyncLoading) return;
    setOutlookSyncLoading(true);
    const alertId = Alert.loading(dict.labels.loading);

    try {
      const res = await fetch(`/api/calendar/${user.istid}/outlook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || dict.errors.update);

      setOutlookSyncEnabled(enabled);
      setUser((prev) => ({ ...prev, outlookCalendarSync: enabled }));
      Alert.dismiss(alertId);
      Alert.success(
        enabled ? dict.buttons.outlook_sync_enabled : dict.buttons.outlook_sync_disabled
      );
    } catch (e) {
      Alert.dismiss(alertId);
      Alert.error(e instanceof Error ? e.message : dict.errors.update);
    } finally {
      setOutlookSyncLoading(false);
    }
  };

  const onCvUpload = async (file: File | null) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      Alert.error(dict.errors.pdf_only);
      return;
    }
    setCvLoading(true);
    let cvAlertId: string | number = "";
    try {
      cvAlertId = Alert.loading(dict.labels.loading);
      const form = new FormData();
      form.append("file", file);
      form.append("istid", user.istid);

      const res = await fetch("/api/user/cv-bank", {
        method: "POST",
        body: form,
      });
      if (!res.ok) throw new Error(dict.errors.cv_upload);
      setHasCV(true);
      Alert.dismiss(cvAlertId);
      Alert.success(dict.cv_upload_success);
    } catch (e) {
      Alert.dismiss(cvAlertId);
      Alert.error(e instanceof Error ? e.message : dict.errors.cv_upload_error);
    } finally {
      setCvLoading(false);
    }
  };

  const onCvRemove = async () => {
    setCvLoading(true);
    try {
      const res = await fetch("/api/user/cv-bank", { method: "DELETE" });
      if (!res.ok) throw new Error(dict.errors.cv_remove);
      setHasCV(false);
      Alert.success(dict.cv_remove_success);
    } catch (e) {
      Alert.error(e instanceof Error ? e.message : dict.errors.cv_remove_error);
    } finally {
      setCvLoading(false);
    }
  };

  const onCvDownload = async () => {
    setCvLoading(true);
    try {
      const res = await fetch("/api/user/cv-bank?download");
      if (!res.ok) throw new Error(dict.errors.cv_not_found);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${user.istid || "cv"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      Alert.error(e instanceof Error ? e.message : dict.errors.cv_download);
    } finally {
      setCvLoading(false);
    }
  };

  const getFieldDisplayName = (field: FieldName) => {
    return dict.fields[field] || field;
  };

  const getValueDisplayName = (field: FieldName, value: string) => {
    if (field === "preferredContactMethod") {
      return (dict.values.preferredContactMethod as Record<string, string>)[value] || value;
    }
    return value || "—";
  };

  return (
    <>
      <ColorfulText as="h1" className={styles.title} text={dict.title} />
      <div className={styles.container}>
        <div className={styles.left}>
          <div className={styles.details}>
            <Image
              src={user.photo}
              alt={dict.photo_alt}
              width={180}
              height={180}
              className={styles.photo}
            />
            <div className={styles.userInfo}>
              <h2 className={styles.name}>{getFirstAndLastName(user?.name)}</h2>
              <p className={styles.istID}>{user?.istid}</p>
              <p className={styles.email}>{user?.email}</p>
            </div>
          </div>
          <div className={styles.contactInfo}>
            <div>
              <div className={styles.contactLabel}>{dict.labels.alternativeEmail}</div>
              <div className={styles.contactField}>
                <FiMail className={styles.icon} />
                <input
                  type="email"
                  className={styles.contactInput}
                  placeholder={dict.placeholders.alternativeEmail}
                  value={altEmailDraft}
                  onChange={(e) => setAltEmailDraft(e.target.value)}
                  onBlur={() => handleBlur("alternativeEmail", altEmailDraft)}
                />
                {user?.alternativeEmail && !user?.alternativeEmailVerified && (
                  <span>{dict.labels.unverified}</span>
                )}
              </div>
            </div>
            <div>
              <div className={styles.contactLabel}>{dict.labels.phone}</div>
              <div className={styles.contactField}>
                <FiPhone className={styles.icon} />
                <input
                  type="tel"
                  className={styles.contactInput}
                  placeholder={dict.placeholders.phone}
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  onBlur={() => handleBlur("phone", phoneDraft)}
                />
              </div>
            </div>
            <div>
              <div className={styles.contactLabel}>{dict.labels.preferredContactMethod}</div>
              <div className={styles.contactField}>
                <RiContactsBook3Line className={styles.icon} />
                <select
                  className={styles.contactSelect}
                  value={preferredDraft}
                  onChange={(e) => handlePreferredChange(e.target.value)}>
                  <option value="email">{dict.values.preferredContactMethod.email}</option>
                  {(altEmailDraft || user?.alternativeEmail) && (
                    <option value="alternativeEmail">
                      {dict.values.preferredContactMethod.alternativeEmail}
                    </option>
                  )}
                  {(phoneDraft || user?.phone) && (
                    <option value="phone">{dict.values.preferredContactMethod.phone}</option>
                  )}
                </select>
              </div>
            </div>
            {isMember && (
              <>
                <div>
                  <div className={styles.contactLabel}>{dict.github_label}</div>
                  <div className={styles.contactField}>
                    <FiGithub className={styles.icon} />
                    <input
                      type="text"
                      className={styles.contactInput}
                      placeholder={dict.github_placeholder}
                      value={githubDraft}
                      onChange={(e) => setGithubDraft(e.target.value)}
                      onBlur={() => handleBlur("github", githubDraft)}
                    />
                  </div>
                </div>
                <div>
                  <div className={styles.contactLabel}>{dict.linkedin_label}</div>
                  <div className={styles.contactField}>
                    <FiLinkedin className={styles.icon} />
                    <input
                      type="text"
                      className={styles.contactInput}
                      placeholder={dict.linkedin_placeholder}
                      value={linkedinDraft}
                      onChange={(e) => setLinkedinDraft(e.target.value)}
                      onBlur={() => handleBlur("linkedin", linkedinDraft)}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        <div className={styles.right}>
          <div className={styles.schedule}>
            <div className={styles.sectionTitle}>
              <FiCalendar className={styles.icon} />
              <span>{dict.sections.calendar}</span>
              <div className={styles.infoBubbleWrapper}>
                <FiInfo className={styles.infoBubble} />
                <div className={styles.tooltip}>
                  {isMember
                    ? dict.sections.calendarTooltipMember
                    : dict.sections.calendarTooltipPublic}
                </div>
              </div>
            </div>
            <p className={styles.infoText}>
              {hasOutlookSync
                ? dict.sections.calendarDescriptionMember
                : dict.sections.calendarDescriptionPublic}
            </p>
            <div className={styles.actionButtons}>
              <a
                className={styles.filledButton}
                onClick={(e) => {
                  e.preventDefault();
                  handleAddCalendar();
                }}
                href="#"
                style={{
                  cursor: calendarLoading ? "not-allowed" : "pointer",
                  opacity: calendarLoading ? 0.6 : 1,
                }}>
                <IoOpenOutline />{" "}
                {calendarLoading ? dict.labels.loading : dict.buttons.open_in_google}
              </a>
            </div>
            {hasOutlookSync && (
              <div className={styles.outlookToggleRow}>
                <ToggleSwitch
                  checked={outlookSyncEnabled}
                  onChange={handleToggleOutlookSync}
                  disabled={outlookSyncLoading}
                  aria-label={dict.buttons.sync_outlook}
                />
                <span className={styles.outlookToggleLabel}>{dict.buttons.sync_outlook}</span>
              </div>
            )}
          </div>
          <div className={styles.cvbank}>
            <div className={styles.sectionTitle}>
              <FiUpload className={styles.icon} />
              <span>{dict.sections.cvbank}</span>
              <div className={styles.infoBubbleWrapper}>
                <FiInfo className={styles.infoBubble} />
                <div className={styles.tooltip}>{dict.sections.cvbankTooltip}</div>
              </div>
            </div>
            {!hasCV ? (
              <>
                <label className={styles.cvUpload} htmlFor="cv-input">
                  <div>
                    <FiUpload className={styles.cvUploadIcon} />
                    <p>{dict.placeholders.cvUpload}</p>
                  </div>
                </label>
                <input
                  id="cv-input"
                  type="file"
                  accept="application/pdf"
                  hidden
                  onChange={(e) => onCvUpload(e.target.files?.[0] ?? null)}
                  disabled={cvLoading}
                />
              </>
            ) : (
              <div className={styles.actionButtons}>
                <button className={styles.button} onClick={onCvDownload} disabled={cvLoading}>
                  <FiDownload /> {dict.buttons.download_cv}
                </button>
                <button className={styles.button} onClick={onCvRemove} disabled={cvLoading}>
                  <FiTrash2 /> {dict.buttons.remove_cv}
                </button>
              </div>
            )}
          </div>
          <div className={styles.accountManagement}>
            <div className={styles.sectionTitle}>
              <FiTrash2 className={styles.dangerIcon} />
              <span>{dict.delete_account.title}</span>
              <div className={styles.infoBubbleWrapper}>
                <FiInfo className={styles.infoBubble} />
                <div className={styles.tooltip}>
                  <p>{dict.delete_account.tooltip}</p>
                  {isMember && (
                    <p className={styles.memberNote}>
                      <strong>{dict.delete_account.member_note_title}</strong>{" "}
                      {dict.delete_account.member_note_text}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.actionButtons}>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => setShowDeleteConfirm(true)}
                disabled={deleteLoading || isMember}>
                <FiTrash2 />{" "}
                {deleteLoading ? dict.delete_account.deleting : dict.delete_account.button}
              </button>
              {isMember && (
                <p className={styles.memberHint}>{dict.delete_account.active_member_hint}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showConfirmDialog}
        message={
          pendingChange
            ? pendingChange.value === ""
              ? dict.confirm_remove_field.replace(
                  "{field}",
                  getFieldDisplayName(pendingChange.field)
                )
              : dict.confirm_change_field
                  .replace("{field}", getFieldDisplayName(pendingChange.field))
                  .replace("{value}", getValueDisplayName(pendingChange.field, pendingChange.value))
            : ""
        }
        confirmLabel={dict.confirm_dialog.confirm}
        cancelLabel={dict.confirm_dialog.cancel}
        onConfirm={handleConfirmChange}
        onCancel={() => {
          setShowConfirmDialog(false);
          setPendingChange(null);
          if (user) resetDrafts(user);
        }}
      />
      <ConfirmDialog
        open={showDeleteConfirm}
        title={dict.delete_account.title}
        message={isMember ? dict.delete_account.confirm_member : dict.delete_account.confirm_user}
        confirmLabel={dict.delete_account.button}
        cancelLabel={dict.confirm_dialog.cancel}
        isDestructive
        onConfirm={handleDeleteAccount}
        onCancel={() => {
          if (!deleteLoading) setShowDeleteConfirm(false);
        }}
      />
    </>
  );
}
