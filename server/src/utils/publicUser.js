function publicUser(user) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    bio: user.bio,
    ratingAvg: user.ratingAvg,
    ratingCount: user.ratingCount,
    sessionsTaught: user.sessionsTaught,
  };
}

publicUser.self = function self(user) {
  if (!user) return null;
  return {
    ...publicUser(user),
    email: user.email,
    learnTags: user.learnTags,
    role: user.role,
    createdAt: user.createdAt,
  };
};

module.exports = publicUser;
