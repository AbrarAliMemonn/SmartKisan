package com.smartagri.service.impl;

import com.smartagri.dto.request.ChatMessageRequest;
import com.smartagri.dto.response.ChatConversationSummary;
import com.smartagri.dto.response.ChatMessageResponse;
import com.smartagri.entity.ChatMessage;
import com.smartagri.exception.ResourceNotFoundException;
import com.smartagri.kafka.SocketIOPushService;
import com.smartagri.repository.ChatMessageRepository;
import com.smartagri.service.ChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatServiceImpl implements ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final SocketIOPushService socketIOPushService;
    private final com.smartagri.repository.SellerProfileRepository sellerProfileRepository;

    private Set<Long> resolveAllIds(Long userId) {
        Set<Long> ids = new HashSet<>();
        if (userId == null) return ids;
        ids.add(userId);
        sellerProfileRepository.findByUserId(userId).ifPresent(sp -> ids.add(sp.getId()));
        sellerProfileRepository.findById(userId).ifPresent(sp -> ids.add(sp.getUserId()));
        return ids;
    }

    @Override
    @Transactional
    public ChatMessageResponse sendMessage(Long senderId, String senderName, String senderRole, ChatMessageRequest request) {
        Long rawRecipientId = request.getRecipientId();
        Long resolvedRecipientUserId = rawRecipientId;
        Optional<com.smartagri.entity.SellerProfile> profileOpt = sellerProfileRepository.findById(rawRecipientId);
        if (profileOpt.isPresent()) {
            resolvedRecipientUserId = profileOpt.get().getUserId();
        }

        ChatMessage message = ChatMessage.builder()
                .senderId(senderId)
                .senderName(senderName)
                .senderRole(senderRole != null ? senderRole : "USER")
                .recipientId(resolvedRecipientUserId)
                .recipientName(request.getRecipientName())
                .productId(request.getProductId())
                .productTitle(request.getProductTitle())
                .productImage(request.getProductImage())
                .message(request.getMessage())
                .offerPrice(request.getOfferPrice())
                .isRead(false)
                .build();

        message = chatMessageRepository.save(message);

        ChatMessageResponse response = toResponse(message);

        // Push live via Socket.IO to recipient
        try {
            socketIOPushService.pushChatMessage(resolvedRecipientUserId, response);
            if (!Objects.equals(resolvedRecipientUserId, rawRecipientId)) {
                socketIOPushService.pushChatMessage(rawRecipientId, response);
            }
        } catch (Exception e) {
            log.warn("Failed to push chat message via socket: {}", e.getMessage());
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getHistory(Long userId, Long otherUserId, Long productId) {
        Set<Long> myIds = resolveAllIds(userId);
        Set<Long> otherIds = resolveAllIds(otherUserId);
        List<ChatMessage> messages;
        if (productId != null) {
            messages = chatMessageRepository.findProductChatHistoryMulti(myIds, otherIds, productId);
        } else {
            messages = chatMessageRepository.findChatHistoryMulti(myIds, otherIds);
        }
        return messages.stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ChatConversationSummary> getConversations(Long userId) {
        Set<Long> myIds = resolveAllIds(userId);
        List<ChatMessage> allMessages = chatMessageRepository.findAllForUserMulti(myIds);

        Map<String, ChatConversationSummary> summaryMap = new LinkedHashMap<>();

        for (ChatMessage msg : allMessages) {
            boolean amSender = myIds.contains(msg.getSenderId());
            Long otherUserId = amSender ? msg.getRecipientId() : msg.getSenderId();
            String otherUserName = amSender ? msg.getRecipientName() : msg.getSenderName();
            Long productId = msg.getProductId();

            String key = otherUserId + "_" + (productId != null ? productId : 0);

            if (!summaryMap.containsKey(key)) {
                long unreadCount = allMessages.stream()
                        .filter(m -> myIds.contains(m.getRecipientId()) &&
                                     Objects.equals(m.getSenderId(), otherUserId) &&
                                     Objects.equals(m.getProductId(), productId) &&
                                     !m.isRead())
                        .count();

                summaryMap.put(key, ChatConversationSummary.builder()
                        .otherUserId(otherUserId)
                        .otherUserName(otherUserName != null ? otherUserName : "User #" + otherUserId)
                        .productId(productId)
                        .productTitle(msg.getProductTitle())
                        .productImage(msg.getProductImage())
                        .lastMessage(msg.getMessage())
                        .lastMessageAt(msg.getCreatedAt())
                        .unreadCount(unreadCount)
                        .build());
            }
        }

        return new ArrayList<>(summaryMap.values());
    }

    @Override
    @Transactional
    public void markAsRead(Long messageId, Long userId) {
        ChatMessage message = chatMessageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found with id: " + messageId));
        Set<Long> myIds = resolveAllIds(userId);
        if (myIds.contains(message.getRecipientId())) {
            message.setRead(true);
            chatMessageRepository.save(message);
        }
    }

    private ChatMessageResponse toResponse(ChatMessage msg) {
        return ChatMessageResponse.builder()
                .id(msg.getId())
                .senderId(msg.getSenderId())
                .senderName(msg.getSenderName())
                .senderRole(msg.getSenderRole())
                .recipientId(msg.getRecipientId())
                .recipientName(msg.getRecipientName())
                .productId(msg.getProductId())
                .productTitle(msg.getProductTitle())
                .productImage(msg.getProductImage())
                .message(msg.getMessage())
                .offerPrice(msg.getOfferPrice())
                .isRead(msg.isRead())
                .createdAt(msg.getCreatedAt())
                .build();
    }
}
