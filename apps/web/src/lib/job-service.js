import { unstable_cache as cache, revalidateTag } from "next/cache";
import { prisma } from "./db.js";
import { sendWebPushNotification } from "./push-notification-service.js";

function currentJobStatus(job) {
  if (job.status !== "ACTIVE" || !/^\d{4}-\d{2}-\d{2}$/.test(job.lastDate || "")) return job.status;
  const deadline = Date.parse(job.lastDate + "T23:59:59+05:30");
  return Number.isFinite(deadline) && Date.now() > deadline ? "CLOSED" : job.status;
}

async function fetchAllJobAlertsInternal() {
  try {
    const dbAlerts = await prisma.jobAlert.findMany({
      orderBy: { publishedAt: "desc" },
    });

    if (dbAlerts.length > 0) {
      return dbAlerts.map((j) => ({
        id: j.id,
        slug: j.slug || j.id,
        category:
          j.category ||
          (j.department?.includes("पोलीस") || j.title?.includes("पोलीस")
            ? "पोलीस भरती (Police Bharti)"
            : j.department?.includes("MPSC") || j.title?.includes("MPSC")
              ? "MPSC"
              : j.department?.includes("महसूल") || j.title?.includes("तलाठी")
                ? "तलाठी भरती (Talathi)"
                : j.department?.includes("जिल्हा") || j.title?.includes("आरोग्य")
                  ? "जिल्हा परिषद (ZP Bharti)"
                  : j.department?.includes("वन")
                    ? "वन विभाग (Forest Dept)"
                    : "इतर सरकारी भरती (General)"),
        department: j.department,
        departmentMr: j.departmentMr || j.department,
        title: j.title,
        titleMr: j.titleMr || j.title,
        vacancies: j.vacancies,
        qualification: j.qualification,
        qualificationMr: j.qualificationMr || j.qualification,
        lastDate: j.lastDate,
        status: currentJobStatus(j),
        statusColor:
          j.statusColor ||
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300",
        officialUrl: j.officialUrl || null,
        notificationPdf: j.notificationPdf || null,
        description: j.description,
        descriptionMr: j.descriptionMr || j.description,
        examSlug: j.examSlug || null,
        salaryRange: j.salaryRange || null,
        ageLimit: j.ageLimit || null,
        selectionProcess: j.selectionProcess || null,
        imageUrl: j.imageUrl || null,
        publishedAt: j.publishedAt,
      }));
    }
  } catch (err) {
    console.error("getAllJobAlerts DB Error:", err?.message);
  }

  return [];
}

/**
 * High-performance cached query for job alerts
 */
export async function getAllJobAlerts() {
  return cache(fetchAllJobAlertsInternal, ["all-job-alerts-key"], {
    revalidate: 120,
    tags: ["job-alerts"],
  })();
}

/**
 * Get single job alert by ID or slug
 */
export async function getJobAlertById(idOrSlug) {
  const target = (idOrSlug || "").toString().toLowerCase();

  try {
    const dbJob = await prisma.jobAlert.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: target }],
      },
    });

    if (dbJob) {
      return {
        id: dbJob.id,
        slug: dbJob.slug || dbJob.id,
        department: dbJob.department,
        departmentMr: dbJob.departmentMr || dbJob.department,
        title: dbJob.title,
        titleMr: dbJob.titleMr || dbJob.title,
        vacancies: dbJob.vacancies,
        qualification: dbJob.qualification,
        qualificationMr: dbJob.qualificationMr || dbJob.qualification,
        lastDate: dbJob.lastDate,
        status: currentJobStatus(dbJob),
        statusColor: dbJob.statusColor || "bg-emerald-100 text-emerald-800",
        officialUrl: dbJob.officialUrl || null,
        notificationPdf: dbJob.notificationPdf || null,
        description: dbJob.description,
        descriptionMr: dbJob.descriptionMr || dbJob.description,
        examSlug: dbJob.examSlug || null,
        salaryRange: dbJob.salaryRange || null,
        ageLimit: dbJob.ageLimit || null,
        selectionProcess: dbJob.selectionProcess || null,
        imageUrl: dbJob.imageUrl || null,
        publishedAt: dbJob.publishedAt,
      };
    }
  } catch (err) {
    console.error("getJobAlertById DB Error:", err?.message);
  }

  return null;
}

/**
 * Create a new job alert and send push/in-app notifications to all students
 */
export async function createJobAlert(data, notifyStudents = true) {
  const slug = (data.title || "job-alert")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const newJob = await prisma.jobAlert.create({
    data: {
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      department: data.department,
      departmentMr: data.departmentMr || data.department,
      title: data.title,
      titleMr: data.titleMr || data.title,
      vacancies: data.vacancies || "पदे उपलब्ध",
      qualification: data.qualification || "पदवीधर / १२ वी",
      qualificationMr: data.qualificationMr || data.qualification,
      lastDate: data.lastDate || "लवकरच",
      status: data.status || "ACTIVE",
      statusColor:
        data.statusColor ||
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300",
      officialUrl: data.officialUrl || "https://maharashtra.gov.in",
      notificationPdf: data.notificationPdf || null,
      description: data.description,
      descriptionMr: data.descriptionMr || data.description,
      examSlug: data.examSlug || "police-01",
      salaryRange: data.salaryRange || "७व्या वेतन आयोगानुसार",
      ageLimit: data.ageLimit || "१८ ते ३८ वर्षे",
      selectionProcess: data.selectionProcess || "CBT ऑनलाइन परीक्षा व कागदपत्र पडताळणी",
      imageUrl: data.imageUrl || null,
    },
  });

  try {
    revalidateTag("job-alerts");
  } catch {}

  if (notifyStudents) {
    // 1. Create In-App Notifications for all active users
    try {
      const users = await prisma.user.findMany({
        where: { status: "ACTIVE" },
        select: { id: true },
      });

      if (users.length > 0) {
        await prisma.notification.createMany({
          data: users.map((u) => ({
            userId: u.id,
            title: `🔥 नवीन भरती जाहिरात: ${newJob.titleMr || newJob.title}`,
            message: `${newJob.departmentMr || newJob.department} - एकूण ${newJob.vacancies}. अर्ज करण्याची शेवटची तारीख: ${newJob.lastDate}`,
            type: "SYSTEM",
          })),
        });
      }
    } catch (e) {
      console.warn("In-app notification broadcast error:", e.message);
    }

    // 2. Send Web Push Notification to all subscribed browsers
    try {
      await sendWebPushNotification({
        title: `🔥 नवीन भरती जाहिरात २०२६`,
        body: `${newJob.titleMr || newJob.title} (${newJob.vacancies})`,
        url: `/jobs/${newJob.slug || newJob.id}`,
      });
    } catch (e) {
      console.warn("Web Push broadcast error:", e.message);
    }
  }

  return newJob;
}

/**
 * Update an existing job alert
 */
export async function updateJobAlert(id, data) {
  try {
    if (prisma?.jobAlert) {
      const updated = await prisma.jobAlert.update({
        where: { id },
        data: {
          department: data.department,
          departmentMr: data.departmentMr || data.department,
          title: data.title,
          titleMr: data.titleMr || data.title,
          vacancies: data.vacancies,
          qualification: data.qualification,
          qualificationMr: data.qualificationMr || data.qualification,
          lastDate: data.lastDate,
          status: data.status || "ACTIVE",
          statusColor: data.statusColor,
          officialUrl: data.officialUrl,
          notificationPdf: data.notificationPdf,
          description: data.description,
          descriptionMr: data.descriptionMr || data.description,
          examSlug: data.examSlug,
          salaryRange: data.salaryRange,
          ageLimit: data.ageLimit,
          selectionProcess: data.selectionProcess,
          imageUrl: data.imageUrl,
        },
      });

      try {
        revalidateTag("job-alerts");
      } catch {}

      return updated;
    }
  } catch (err) {
    console.error("Error updating job alert:", err?.message);
    throw err;
  }
}

/**
 * Delete a single job alert
 */
export async function deleteJobAlert(id) {
  try {
    if (prisma?.jobAlert) {
      const deleted = await prisma.jobAlert.delete({
        where: { id },
      });
      try {
        revalidateTag("job-alerts");
      } catch {}
      return deleted;
    }
  } catch (err) {
    console.error("Error deleting job alert:", err?.message);
    throw err;
  }
}

/**
 * Bulk delete job alerts
 */
export async function deleteJobAlerts(ids) {
  if (!Array.isArray(ids) || ids.length === 0) return { count: 0 };
  try {
    if (prisma?.jobAlert) {
      const result = await prisma.jobAlert.deleteMany({
        where: { id: { in: ids } },
      });
      try {
        revalidateTag("job-alerts");
      } catch {}
      return { success: true, count: result.count };
    }
  } catch (err) {
    console.error("Error in deleteJobAlerts:", err?.message);
    throw err;
  }
  return { success: true, count: 0 };
}
