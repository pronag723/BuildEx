
import { getLang, translate } from "./translate.mjs";

const EXACT = {
  "You are sending messages too quickly. Please wait a moment.": "server.tooFast",
  "Not authenticated": "server.notAuthenticated",
  "Invalid recipient": "server.invalidRecipient",
  "Recipient not found": "server.recipientNotFound",
  "This member is not accepting direct messages.": "server.notAcceptingMessages",
  "You have started too many new conversations in the past hour. Please try again later.":
    "server.tooManyConversationsHour",
  "You have reached the daily limit for starting new conversations. Please try again tomorrow.":
    "server.tooManyConversationsDay",
  "Conversation not found": "server.conversationNotFound",
  "Please describe what is wrong with this conversation.": "server.describeReport",
  "You have already reported this conversation. Our team is reviewing it.":
    "server.alreadyReported",
  "You have submitted too many reports today. Please try again tomorrow.":
    "server.tooManyReports",
  "No builder given": "server.noBuilderGiven",
  "That builder profile does not exist": "server.builderNotFound",
  "No image given": "server.noImageGiven",
  "A report is closed as either reviewed or dismissed": "server.reportCloseState",
  "That report does not exist": "server.reportNotFound",
  "You can have up to 300 works.": "server.tooManyWorks",
  "You can have up to 12 price tiers.": "server.tooManyTiers",
  "A work can have up to 10 photos.": "server.tooManyPhotos",
  "A work can credit up to 8 co-authors.": "server.tooManyCoauthors",
  "That price tier belongs to another builder.": "server.foreignTier",
  "That work belongs to another builder.": "server.foreignWork",
  "You cannot credit yourself as a co-author.": "server.selfCoauthor",
  "That builder is not on BuildEx.": "server.builderNotOnSite",
  "Not signed in": "server.notSignedIn",
  "Sign in to like works.": "server.signInToLike",
  "That work is not available.": "server.workUnavailable",
  "You cannot like your own work.": "server.ownWorkLike",
  "You are liking too quickly. Please try again later.": "server.likingTooFast",
  "Sign in to leave a review.": "server.signInToReview",
  "You cannot review yourself.": "server.selfReview",
  "Choose a rating from 1 to 5.": "server.chooseRating",
  "Write at least 20 characters.": "server.reviewTooShort",
  "A review can be up to 1500 characters.": "server.reviewTooLong",
  "You have written too many reviews today. Please try again tomorrow.": "server.tooManyReviews",
  "That review is not available.": "server.reviewUnavailable",
  "You cannot report your own review.": "server.ownReviewReport",
  "Please describe what is wrong with this review.": "server.describeReviewReport",
  "You have already reported this review. Our team is reviewing it.":
    "server.alreadyReportedReview",
  "That review does not exist": "server.reviewNotFound",
  "That work does not exist": "server.workNotFound",
  "Supabase not configured": "server.notConfigured",
  "Message is empty": "server.messageEmpty",
  "Missing conversation": "server.missingConversation",
  "No image selected": "server.noImageSelected",
  "Image upload failed": "server.imageUploadFailed",
  "No conversation to report": "server.noConversationToReport",
  "Sent a photo": "server.sentPhoto",
  "New message": "server.newMessage",
  "Someone": "server.someone",
  "Photo": "server.photo",
  "Request closed": "server.requestClosed",
  "BuildEx Support": "server.buildexSupport",
  "Unknown support topic": "server.unknownSupportTopic",
  "That post does not exist": "server.postNotFound",
  "Edited the brief": "server.editedBrief",
  "Proposed terms": "server.proposedTerms",
  "Took the order": "server.tookOrder",
  "Accepted the terms": "server.acceptedTerms",
  "Turned down the terms": "server.turnedDownTerms",
  "Declined the order": "server.declinedOrder",
  "Delivered the work": "server.deliveredWork",
  "Confirmed the order is complete": "server.confirmedComplete",
  "Cancelled the order": "server.cancelledOrder",
  "Asked to confirm the order": "server.askedToConfirm",
  "Order not found": "server.orderNotFound",
  "This order has already moved on. Refresh the chat.": "server.orderMovedOn",
  "You have sent too many briefs today. Please try again tomorrow.": "server.tooManyBriefs",
  "You already have three open orders with this builder.": "server.tooManyOpenOrders",
  "Choose what to build.": "server.chooseWhat",
  "Give the brief a title of up to 80 characters.": "server.briefTitle",
  "Pick up to three styles.": "server.tooManyStyles",
  "One of the styles is not on the list.": "server.unknownStyle",
  "Choose Java or Bedrock.": "server.javaOrBedrock",
  "Write the version like 1.21 or 1.20.4.": "server.versionFormat",
  "Choose how the build is delivered.": "server.chooseDelivery",
  "The deadline is not a valid date.": "server.badDeadlineDate",
  "Pick a deadline between today and two years from now.": "server.deadlineRange",
  'The budget "from" is higher than "to".': "server.budgetOrder",
  "The description can be up to 2000 characters.": "server.descriptionLong",
  "The extra notes can be up to 500 characters.": "server.extraLong",
  "Use whole numbers for sizes and budget.": "server.wholeNumbers",
  "A brief can have up to 10 references.": "server.tooManyRefs",
  "One of the references is not valid.": "server.badRef",
  "Enter a price in rubles.": "server.enterPrice",
  "Pick a reason.": "server.pickReason",
  "The note can be up to 300 characters.": "server.note300",
  "The note can be up to 500 characters.": "server.note500",
  "You can remind once a day.": "server.remindDaily",
  "You can review an order once it is complete.": "server.reviewAfterComplete",
  "3D preview": "server.preview3d",
  "The preview files are not valid.": "server.badPreviewFiles",
  "The caption can be up to 200 characters.": "server.caption200",
  "Chose another builder": "server.choseAnother",
  "Sign in to save works.": "server.signInToSave",
  "You already have three open requests. Close one first.": "server.threeOpenRequests",
  "That request is not open.": "server.requestNotOpen",
  "That request is not available.": "server.requestUnavailable",
  "That request is no longer open.": "server.requestClosed",
  "Only builders with a visible profile can respond.": "server.buildersVisibleOnly",
  "You cannot respond to your own request.": "server.ownRequest",
  "You have already responded to this request.": "server.alreadyResponded",
  "You have responded to too many requests today. Please try again tomorrow.": "server.tooManyResponses",
  "Write a message of up to 1000 characters.": "server.responseLength",
  "Attach up to three works.": "server.threeWorks",
  "You can only attach your own works.": "server.ownWorksOnly",
  "Please describe what is wrong.": "server.describeWrong",
  "You have already reported this. Our team is reviewing it.": "server.alreadyReportedThis",
  "Pick what kind of topic this is.": "server.pickKind",
  "The title is 3 to 120 characters.": "server.titleLength",
  "The text can be up to 10000 characters.": "server.topicTextLength",
  "You have started too many topics today. Please try again tomorrow.": "server.tooManyTopics",
  "Topic not found": "server.topicNotFound",
  "A reply can be up to 5000 characters.": "server.replyLength",
  "The quoted reply is not available.": "server.quoteUnavailable",
  "You have replied too many times today. Please try again tomorrow.": "server.tooManyReplies",
  "Reply not found": "server.replyNotFound",
  "You cannot mark your own post as helpful.": "server.ownHelpful",
  "The reply is not available.": "server.replyUnavailable",
  "A message can be up to 1000 characters.": "server.chatLength",
  "A moderator has paused your messages in the chat for a while.": "server.chatMuted",
  "You have sent a lot of messages today. Please try again tomorrow.": "server.chatPerDay",
  "The message you are replying to is not available.": "server.chatReplyGone",
  "Message not found": "server.messageNotFound",
  "The prize is up to 120 characters.": "server.prizeLength",
  "Pick an end date between one hour and one year from now.": "server.contestEnd",
  "Up to 10 photos.": "server.upToTenPhotos",
  "The same photo is attached twice.": "server.samePhotoTwice",
  "A photo did not upload correctly. Please try again.": "server.photoUploadBroken",
  "Add 1 to 10 photos of the build.": "server.libraryPhotos",
  "The file did not upload correctly. Please try again.": "server.fileUploadBroken",
  "The file name is up to 120 characters.": "server.fileNameLength",
  "The file can be up to 20 MB.": "server.fileTooLarge",
  "You have shared enough files for today. Please try again tomorrow.": "server.tooManyFiles",
  "File not found": "server.fileNotFound",
  "Only .schem, .schematic, .litematic, .nbt, .mcstructure and .zip files can be shared.": "server.fileType",
};

const PHOTO_PREFIX = "Photo · ";
const SUPPORT_PREFIX = "Support · ";
const BRIEF_PREFIX = "Brief · ";
const PREVIEW_PREFIX = "3D preview · ";
const RESPONSE_PREFIX = "Response · ";
const FORUM_REPLY_PREFIX = "Reply · ";

export function translateServerText(text, lang) {
  if (lang !== "ru" || typeof text !== "string" || !text) return text;
  const key = EXACT[text.trim()];
  if (key) return translate(key, null, lang);
  if (text.startsWith(PHOTO_PREFIX)) {
    return translate("server.photoCaption", { caption: text.slice(PHOTO_PREFIX.length) }, lang);
  }
  if (text.startsWith(FORUM_REPLY_PREFIX)) {
    return translate("server.forumReply", { title: text.slice(FORUM_REPLY_PREFIX.length) }, lang);
  }
  if (text.startsWith(RESPONSE_PREFIX)) {
    return translate("server.responsePreview", { title: text.slice(RESPONSE_PREFIX.length) }, lang);
  }
  if (text.startsWith(PREVIEW_PREFIX)) {
    return translate("server.preview3dCaption", { caption: text.slice(PREVIEW_PREFIX.length) }, lang);
  }
  if (text.startsWith(BRIEF_PREFIX)) {
    return translate("server.briefPreview", { title: text.slice(BRIEF_PREFIX.length) }, lang);
  }
  if (text.startsWith(SUPPORT_PREFIX)) {
    return translate("server.supportFrom", { name: text.slice(SUPPORT_PREFIX.length) }, lang);
  }
  return text;
}

export function serverMessage(error, fallbackKey, lang = getLang()) {
  const message = error?.message;
  return message ? translateServerText(message, lang) : translate(fallbackKey, null, lang);
}
