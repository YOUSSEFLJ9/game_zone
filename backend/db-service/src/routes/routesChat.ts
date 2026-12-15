// this file contains all the routes for the chat application.
import { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { hidePrivateFields } from "../utils/privateFields";

type FileMessageBody = {
    from: string;
    to: string;
    message: string;
    fileType: string;
    fileUrl: string;
    filename: string;
    thumbnailPath: string;
    timeSendMessage: string;
};

export default async function routesChat(fastify: FastifyInstance) {
    hidePrivateFields(fastify);

    // access the db instance
    const db = fastify.db;

    fastify.get("/hello", async (request:FastifyRequest , reply: FastifyReply) => {
        try {
            const stmt = db.prepare("SELECT * from users");
            const users = stmt.all();
            console.log(users);
            return { status: "ok", message: "Hello from DB service!" , users: users};
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error connecting to database." });
        }
    });

    // route that check if the user exists in the database
    fastify.post("/checkuser", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { userId } = request.body as { userId: string };
            const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
            const user = stmt.get(userId);
            if (user) {
                return { exists: true };
            } else {
                return { exists: false };
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error checking user in database." });
        }
    });


    // route check if the users are friends
    fastify.post("/arefriends", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { userId1, userId2, checkAccepted } = request.body as { userId1: string, userId2: string, checkAccepted: boolean };
             // that the correct way to check friendship
        // SELECT * FROM friends
        // WHERE
        //     ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))
        //     AND status = 'accepted'
            let stmt;
            if (checkAccepted) {
                stmt =  db.prepare(`
                    SELECT * FROM friends
                    WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) AND ( status = 'accepted')
                `);
            }else {
                stmt =  db.prepare(`
                    SELECT * FROM friends
                    WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) AND ( status = 'accepted' OR status = 'blocked')
                `);
            }
            
    
            const friendship = stmt.get(userId1, userId2, userId2, userId1);
            if (friendship) {
                return { areFriends: true };
            } else {
                return { areFriends: false };
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error checking friendship in database." });
        }
    }
    );


    // route to add the message between two users to the database
    fastify.post("/addmsg", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { from, to, message, timeSendMessage } = request.body as { from: string, to: string, message: string, timeSendMessage: string };
            const stmt = db.prepare(`
                INSERT INTO messages (sender_id, receiver_id, message, timestamp)
                VALUES (?, ?, ?, ?)
            `);
    
            const info = stmt.run(from, to, message, timeSendMessage);
            
            if (info.changes === 0) {
                reply.status(400).send({success: false ,  error: 'Failed to add message' });
                return;
            }
             
            return { success: true, messageId: info.lastInsertRowid };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error adding message to database." });
        }
    });


    // this route will be responsible for getting all messages between two users
    fastify.post("/getmsgs", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { userId1, userId2, limit, offset } = request.body as { userId1: string, userId2: string, limit: number, offset: number };
            const stmt = db.prepare(`
                SELECT * FROM messages
                WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
                ORDER BY timestamp DESC
                LIMIT ? OFFSET ?
            `);
            const messages = stmt.all(userId1, userId2, userId2, userId1, limit, offset);
            console.log(messages);
            return { messages };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error retrieving messages from database." });
        }
    });


    // route that will be used to block a user
    fastify.post("/blockuser", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { from, to } = request.body as { from: string, to: string };
            const stmt = db.prepare(`Update friends
                SET status = 'blocked', blocked_by = ?
                WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
            `);
            try {
                const info = stmt.run(from, from, to, to, from);
                if (info.changes === 0) {
                    reply.status(400).send({ success: false, error: 'Failed to block user' });
                    return;
                }
                return { success: true };
            } catch (error) {
                // Handle unique constraint violation (user already blocked)
               return reply.status(400).send({ success: false, error: 'Failed to block user' });
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error blocking user in database." });
        }
    });

    // check if the user that wants to unblock is the one who blocked
    fastify.post("/canunblock", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { from, to } = request.body as { from: string, to: string };
            console.log("Can unblock request from:", from, "to:", to);
            const stmt = db.prepare(`
                SELECT * FROM friends
                WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
                AND status = 'blocked'
                AND blocked_by = ?
            `);
            const friendship = stmt.get(from, to, to, from, from);
            if (friendship) {
                return { canUnblock: true };
            } else {
                return { canUnblock: false };
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error checking unblock permission in database." });
        }
    });

    // route that will be used to unblock a user
    fastify.post("/unblockuser", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { from, to } = request.body as { from: string, to: string };
            console.log("Unblock request from:", from, "to:", to);
            const stmt = db.prepare(`Update friends
                SET status = 'accepted', blocked_by = NULL
                WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
            `);
            try {
                const info = stmt.run(from, to, to, from);
                if (info.changes === 0) {
                    reply.status(400).send({ success: false, error: 'Failed to unblock user' });
                    return;
                }
                return { success: true };
            } catch (error) {
                // Handle unique constraint violation (user already blocked)
               return reply.status(400).send({ success: false, error: 'Failed to unblock user' });
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error unblocking user in database." });
        }
    });

    // route to check if the message exists and belongs to the sender
    fastify.post("/checkMesg", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const {from, to, messageId } = request.body as {from: string, to: string, messageId: string};
            const stmt = db.prepare('SELECT * FROM messages WHERE id = ? AND (sender_id = ? AND receiver_id = ?)');
            const message = stmt.get(messageId, from, to);
    
            if (message) {
                return { exists: true };
            } else {
                return { exists: false };
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error checking message in database." });
        }
    });

    // route to delete a message
    fastify.post("/deletemsg", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { messageId } = request.body as { messageId: string };
            const stmt = db.prepare('DELETE FROM messages WHERE id = ?');
            const info = stmt.run(messageId);
    
            if (info.changes === 0) {
                reply.status(400).send({ success: false , message: 'Failed to delete message.' });
                return false;
            }
    
            return { success: true };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error deleting message from database." });
        }
    });

    // route to edit a message
    fastify.post("/editmsg", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const {from, to ,messageId, newMessage } = request.body as {from:string, to: string,  messageId: string, newMessage: string };
            const stmt = db.prepare(`
                UPDATE messages
                SET message = ?
                WHERE id = ? AND sender_id = ? AND receiver_id = ?
            `);
            const info = stmt.run(newMessage, messageId, from, to);
    
            if (info.changes === 0) {
                reply.status(400).send({ success: false , message: 'Failed to edit message.' });
                return false;
            }
    
            return { success: true };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error editing message in database." });
        }
    });


    // route to get all friends of a user and the last message exchanged with each friend
    fastify.post("/friends", async (request: FastifyRequest, reply: FastifyReply) => {
        try {

            const { userId } = request.body as { userId: string };
            const sql = `
            WITH UserRelationships AS (
              SELECT receiver_id AS contact_id, status, blocked_by, sender_id as initiator FROM friends
              WHERE sender_id = ? AND status IN ('accepted', 'blocked')
              UNION
              SELECT sender_id AS contact_id, status, blocked_by, sender_id as initiator FROM friends
              WHERE receiver_id = ? AND status IN ('accepted', 'blocked')
            ),
            
            LastMessages AS (
              SELECT
                message,
                type,
                sender_id,
                receiver_id,
                ROW_NUMBER() OVER(
                  PARTITION BY CASE WHEN sender_id > receiver_id THEN receiver_id || ':' || sender_id ELSE sender_id || ':' || receiver_id END
                  ORDER BY timestamp DESC
                ) as rn
              FROM messages
              WHERE sender_id = ? OR receiver_id = ?
            )
        
            SELECT
              u.id,
              u.fullName,
              u.userName,
              u.imageUrl,
              u.online_in_chat,
              u.last_seen_in_chat AS lastSeen,
              ur.status,
              ur.blocked_by AS blockedBy,
              lm.message AS lastMessageContent,
              lm.type AS lastMessageType
            FROM UserRelationships ur
            JOIN users u ON u.id = ur.contact_id
            
            LEFT JOIN LastMessages lm ON (
                (lm.sender_id = ur.contact_id AND lm.receiver_id = ?) OR
                (lm.sender_id = ? AND lm.receiver_id = ur.contact_id)
            ) AND lm.rn = 1; -- Only join with the most recent message
          `;
        
            const stmt = db.prepare(sql);
            const friends = stmt.all(
                userId, // for UserRelationships
                userId, // for UserRelationships
                userId, // for LastMessages
                userId, // for LastMessages
                userId, // for the new JOIN condition (receiver_id)
                userId  // for the new JOIN condition (sender_id)
            )
    
            return { friends };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error retrieving friends from database." });
        }
    });


    // route insert a message if it's a file
    fastify.post("/addfilemsg", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { from, to, message, fileType, fileUrl,  filename, thumbnailPath,timeSendMessage } = request.body as FileMessageBody;
            const stmt = db.prepare(`
                INSERT INTO messages (sender_id, receiver_id, message,type, url, file_name, thumbnail_url, timestamp)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
              `);
            
    
            const info = stmt.run(
                from, // sender_id
                to, // receiver_id
                message,
                fileType, // type
                fileUrl, // url
                filename, // file_name
                thumbnailPath,
                timeSendMessage, // timestamp
              );
            
            if (info.changes === 0) {
                reply.status(400).send({success: false ,  error: 'Failed to add message' });
                return;
            }
             
            return { success: true, messageId: info.lastInsertRowid };
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error adding file message to database." });
        }
    });

    // type for the body of the request to update online status
    type OnlineStatusBody = {
        userId: string;
        status: boolean;
        updateLastSeen: boolean;
        time: string;
    };

    // update online status route
    fastify.post("/setOnlineStatus", async (request: FastifyRequest, reply: FastifyReply) => {
        try {
            const { userId, status, updateLastSeen, time } = request.body as OnlineStatusBody;
            let stmt;
            let result;
            if (updateLastSeen) { 
                stmt = db.prepare(`UPDATE users SET online_in_chat = ?, last_seen_in_chat = ? WHERE id = ?`);
                result = stmt.run(status ? 1 : 0, time, userId);
            } else {
                stmt = db.prepare(`UPDATE users SET online_in_chat = ? WHERE id = ?`);
                result = stmt.run(status ? 1 : 0, userId);
            }
    
            if (result.changes === 0) {
                reply.status(400).send({ success: false , message: `Failed to update online_in_chat status for user ${userId}` });
                return;
            } else {
                return { success: true, message: `User ${userId} online_in_chat status updated to ${status}` };
            }
        } catch (error) {
            return reply.status(400).send({ status: "error", message: "Error updating online status in database." });
        }
    });
}