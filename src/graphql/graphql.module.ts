// import { Module } from '@nestjs/common';
// import { GraphQLModule } from '@nestjs/graphql';
// import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';

// @Module({
//   imports: [
//     GraphQLModule.forRoot<ApolloDriverConfig>({
//       driver: ApolloDriver,
//       autoSchemaFile: 'schema.gql',
//       playground: {
//         settings: {
//           'request.credentials': 'include',
//         },
//       },
//       debug: true,
//       context: ({ req, res }) => {
//         // Log incoming request
//         console.log('=== GRAPHQL REQUEST ===');
//         console.log('Headers:', req.headers);
//         console.log('Body:', req.body);
        
//         return { req, res };
//       },
//       buildSchemaOptions: {
//         dateScalarMode: 'timestamp',
//       },
//       formatError: (error) => {
//         console.error('GraphQL Error:', error);
//         return error;
//       },
//     })
//   ],
//   exports: [GraphQLModule],
// })
// export class AppGraphQLModule {}

import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: 'schema.gql',
      playground: true, 
    }),
  ],
  exports: [GraphQLModule],
})
export class AppGraphQLModule {}