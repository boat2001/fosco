// src/Utils/index.js

export const rolesTitles = {
  student: "Student",
  src_rep: "SRC",
  course_rep: "Course Rep",
  hall_rep: "Hall Rep",
  department_rep: "Dept. Rep",
};

export const roleDefaultRoutes = {
  student: "/student-dashboard",
  src_rep: "/src-rep-dashboard",
  course_rep: "/course-rep-dashboard",
  hall_rep: "/hall-rep-dashboard",
  department_rep: "/dept-rep-dashboard",
  };

export const getRoleDisplayName = (roleKey) => {
  return rolesTitles[roleKey] || "User"; // Fallback to "User" if role not found
};

export const getRoleDisplayNameFromUser = (user) => {
  if (!user || !user.activeRole) return "User";
  return rolesTitles[user.activeRole] || user.activeRole;
};

const normalizeBrandText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const firstNonEmptyString = (...values) => {
  for (const value of values) {
    const next = String(value || "").trim();
    if (next) return next;
  }
  return "";
};

const LOCAL_COLLEGE_BRANDS = [
  {
    logo: "/howfar/fosco.png",
    name: "Fosco College of Education",
    shortName: "FSCE",
    website: "https://fosco.edu.gh",
    keywords: ["fosco", "fsce", "fosco college", "fosco college of education", "foso", "foso college"]
  }
];

const normalizeWebsiteUrl = (value) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, "")}`;
};

const findLocalCollegeBrand = (...candidates) => {
  const normalized = candidates
    .map(normalizeBrandText)
    .filter(Boolean)
    .join(" ");
  if (!normalized) return null;

  return (
    LOCAL_COLLEGE_BRANDS.find((brand) =>
      brand.keywords.some((keyword) => normalized.includes(normalizeBrandText(keyword)))
    ) || null
  );
};

const isLegacyLogoPath = (value) => /^\/colleges\//i.test(String(value || "").trim());

export const resolveCollegeBranding = ({
  collegeInfo,
  userCollege,
  user,
  fallbackName = "College"
} = {}) => {
  const sourceCollege = collegeInfo || userCollege || user?.college || user?.collegeInfo || null;
  const localBrand = findLocalCollegeBrand(
    sourceCollege?.id,
    sourceCollege?.code,
    sourceCollege?.slug,
    sourceCollege?.shortName,
    sourceCollege?.name,
    user?.collegeId,
    user?.collegeName
  );

  const preferredLogo = firstNonEmptyString(
    sourceCollege?.logo,
    sourceCollege?.logoUrl,
    sourceCollege?.logoURI,
    sourceCollege?.logoUri
  );

  const resolvedLogo =
    localBrand?.logo && isLegacyLogoPath(preferredLogo)
      ? localBrand.logo
      : preferredLogo || localBrand?.logo || "";

  const collegeName = firstNonEmptyString(
    sourceCollege?.name,
    sourceCollege?.shortName,
    user?.collegeName,
    localBrand?.name,
    user?.collegeId,
    fallbackName
  );

  const collegeWebsite = normalizeWebsiteUrl(
    firstNonEmptyString(
      sourceCollege?.website,
      sourceCollege?.websiteUrl,
      sourceCollege?.websiteURL,
      sourceCollege?.settings?.website,
      sourceCollege?.settings?.websiteUrl,
      localBrand?.website
    )
  );

  return {
    collegeName,
    collegeLogo: resolvedLogo || null,
    collegeWebsite: collegeWebsite || null,
    collegeInitial: (collegeName || fallbackName || "C").charAt(0).toUpperCase()
  };
};

